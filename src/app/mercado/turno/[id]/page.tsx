"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Printer,
  RefreshCw,
  Star,
  UserX,
  Users,
  X,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface StoreInfo {
  id: string;
  business_name: string;
  cnpj: string | null;
  neighborhood: string | null;
  address: string;
  city: string;
}

interface ShiftDetail {
  id: string;
  store_id: string;
  role_needed: string;
  description: string | null;
  shift_date: string;
  start_time: string;
  end_time: string;
  pay_amount: number;
  spots_total: number;
  spots_filled: number;
  status: string;
  stores: StoreInfo | null;
}

interface WorkerProfileRow {
  id: string;
  cpf: string | null;
  cnpj_mei: string | null;
  legal_status: string;
  skills: string[];
  bio: string | null;
  rating_avg: number;
  rating_count: number;
  completed_shifts_count: number;
  profiles: {
    id: string;
    full_name: string;
    phone: string | null;
  } | null;
}

interface ApplicationRow {
  id: string;
  shift_id: string;
  worker_id: string;
  status: string;
  check_in_at: string | null;
  check_out_at: string | null;
  worker_profiles: WorkerProfileRow | null;
}

const LEGAL_LABELS: Record<string, string> = {
  diarista: "Diária avulsa",
  mei: "MEI ativo",
  intermitente: "Intermitente CLT",
};

function formatDateBR(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatTimeShort(timeStr: string): string {
  return timeStr.slice(0, 5);
}

function formatTimestampTime(ts: string | null): string {
  if (!ts) return "--:--";
  const d = new Date(ts);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function extractBairroFromBio(bio: string | null): string {
  if (!bio) return "";
  const match = bio.match(/Bairro:\s*([^|]+)/i);
  return match ? match[1].trim() : "";
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function MercadoTurnoContent() {
  const params = useParams<{ id: string }>();
  const shiftId = params?.id;

  const [activeTab, setActiveTab] = useState<"confirmed" | "compatible">(
    "compatible"
  );
  const [shift, setShift] = useState<ShiftDetail | null>(null);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [compatibleWorkers, setCompatibleWorkers] = useState<WorkerProfileRow[]>(
    []
  );
  const [ratingsMap, setRatingsMap] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [receiptApp, setReceiptApp] = useState<ApplicationRow | null>(null);

  const loadData = useCallback(async (silent = false) => {
    if (!shiftId) return;
    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage("Supabase não configurado neste ambiente.");
      setIsLoading(false);
      return;
    }

    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
      setErrorMessage(null);
    }
    try {
      const { data: shiftData, error: shiftError } = await supabase
        .from("shifts")
        .select(
          `id, store_id, role_needed, description, shift_date, start_time, end_time, pay_amount, spots_total, spots_filled, status,
           stores ( id, business_name, cnpj, neighborhood, address, city )`
        )
        .eq("id", shiftId)
        .single();

      if (shiftError || !shiftData) {
        throw new Error(shiftError?.message ?? "Turno não encontrado.");
      }

      const typedShift = shiftData as unknown as ShiftDetail;
      setShift(typedShift);

      const { data: appsData, error: appsError } = await supabase
        .from("shift_applications")
        .select(
          `id, shift_id, worker_id, status, check_in_at, check_out_at,
           worker_profiles (
             id, cpf, cnpj_mei, legal_status, skills, bio, rating_avg, rating_count, completed_shifts_count,
             profiles ( id, full_name, phone )
           )`
        )
        .eq("shift_id", shiftId);

      if (appsError) {
        throw new Error(appsError.message);
      }

      setApplications((appsData as unknown as ApplicationRow[]) ?? []);

      const { data: workersData, error: workersError } = await supabase
        .from("worker_profiles")
        .select(
          `id, cpf, cnpj_mei, legal_status, skills, bio, rating_avg, rating_count, completed_shifts_count,
           profiles ( id, full_name, phone )`
        )
        .contains("skills", [typedShift.role_needed])
        .order("rating_avg", { ascending: false });

      if (workersError) {
        throw new Error(workersError.message);
      }

      setCompatibleWorkers((workersData as unknown as WorkerProfileRow[]) ?? []);

      // Load existing reviews for this shift
      const { data: reviewsData } = await supabase
        .from("reviews")
        .select("reviewee_id, rating")
        .eq("shift_id", shiftId);

      if (reviewsData) {
        const map: Record<string, number> = {};
        for (const r of reviewsData) {
          map[r.reviewee_id] = r.rating;
        }
        setRatingsMap(map);
      }
    } catch (err) {
      if (!silent) {
        setErrorMessage(
          err instanceof Error ? err.message : "Erro ao carregar dados do turno."
        );
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [shiftId]);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  const confirmedApps = applications.filter((app) =>
    ["accepted", "checked_in", "completed"].includes(app.status)
  );
  const notifiedIds = new Set(
    applications
      .filter((app) =>
        ["notified", "accepted", "checked_in", "completed"].includes(app.status)
      )
      .map((app) => app.worker_id)
  );

  const storeNeighborhood =
    shift?.stores?.neighborhood?.toLowerCase().trim() ?? "";

  const handleCallWhatsApp = async (worker: WorkerProfileRow) => {
    if (!shift || !supabase || !worker.profiles?.phone) return;

    setActionLoadingId(worker.id);
    try {
      const { error } = await supabase.from("shift_applications").upsert(
        {
          shift_id: shift.id,
          worker_id: worker.id,
          status: "notified",
        },
        { onConflict: "shift_id,worker_id" }
      );

      if (!error) {
        setApplications((prev) => {
          const exists = prev.some((a) => a.worker_id === worker.id);
          if (exists) {
            return prev.map((a) =>
              a.worker_id === worker.id && a.status === "pending"
                ? { ...a, status: "notified" }
                : a
            );
          }
          return [
            ...prev,
            {
              id: `temp-${worker.id}`,
              shift_id: shift.id,
              worker_id: worker.id,
              status: "notified",
              check_in_at: null,
              check_out_at: null,
              worker_profiles: worker,
            },
          ];
        });
      }

      const phoneDigits = onlyDigits(worker.profiles.phone);
      const firstName = worker.profiles.full_name.split(" ")[0];
      const storeName = shift.stores?.business_name ?? "Nosso mercado";
      const dateBR = formatDateBR(shift.shift_date);
      const start = formatTimeShort(shift.start_time);
      const end = formatTimeShort(shift.end_time);
      const pay = Number(shift.pay_amount).toFixed(2).replace(".", ",");
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const link = `${origin}/vaga/${shift.id}`;

      const text = `Olá ${firstName}! O ${storeName} abriu um turno extra para ${shift.role_needed} dia ${dateBR} das ${start} às ${end} por R$ ${pay}. Quer pegar essa vaga? Aceite aqui: ${link}`;

      window.open(
        `https://wa.me/55${phoneDigits}?text=${encodeURIComponent(text)}`,
        "_blank",
        "noopener,noreferrer"
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCheckIn = async (app: ApplicationRow) => {
    if (!supabase) return;
    setActionLoadingId(app.id);
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("shift_applications")
        .update({ status: "checked_in", check_in_at: now })
        .eq("id", app.id);

      if (error) throw new Error(error.message);

      setApplications((prev) =>
        prev.map((a) =>
          a.id === app.id
            ? { ...a, status: "checked_in", check_in_at: now }
            : a
        )
      );
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Erro ao registrar check-in."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleNoShow = async (app: ApplicationRow) => {
    if (!supabase || !shift) return;
    setActionLoadingId(app.id);
    try {
      const { error } = await supabase
        .from("shift_applications")
        .update({ status: "no_show" })
        .eq("id", app.id);

      if (error) throw new Error(error.message);

      // Reduce rating_avg by 0.5 (minimum 1.0)
      const currentRating = Number(app.worker_profiles?.rating_avg ?? 5);
      const newRating = Math.max(1.0, Number((currentRating - 0.5).toFixed(2)));
      await supabase
        .from("worker_profiles")
        .update({ rating_avg: newRating })
        .eq("id", app.worker_id);

      // Release 1 spot in shifts
      const newFilled = Math.max(0, shift.spots_filled - 1);
      await supabase
        .from("shifts")
        .update({ spots_filled: newFilled, status: "open" })
        .eq("id", shift.id);

      setShift((prev) =>
        prev ? { ...prev, spots_filled: newFilled, status: "open" } : prev
      );
      setApplications((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, status: "no_show" } : a))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao registrar falta.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCheckOut = async (app: ApplicationRow) => {
    if (!supabase) return;
    setActionLoadingId(app.id);
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("shift_applications")
        .update({ status: "completed", check_out_at: now })
        .eq("id", app.id);

      if (error) throw new Error(error.message);

      const currentCount = Number(
        app.worker_profiles?.completed_shifts_count ?? 0
      );
      await supabase
        .from("worker_profiles")
        .update({ completed_shifts_count: currentCount + 1 })
        .eq("id", app.worker_id);

      setApplications((prev) =>
        prev.map((a) =>
          a.id === app.id
            ? {
                ...a,
                status: "completed",
                check_out_at: now,
                worker_profiles: a.worker_profiles
                  ? {
                      ...a.worker_profiles,
                      completed_shifts_count: currentCount + 1,
                    }
                  : null,
              }
            : a
        )
      );
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Erro ao finalizar turno."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRateWorker = async (app: ApplicationRow, rating: number) => {
    if (!supabase || !shift) return;
    const managerId =
      typeof window !== "undefined" ? localStorage.getItem("manager_id") : null;
    if (!managerId) {
      alert("Sessão do gerente não encontrada. Faça login novamente.");
      return;
    }

    setActionLoadingId(app.id);
    try {
      const { error: reviewError } = await supabase.from("reviews").upsert(
        {
          shift_id: shift.id,
          reviewer_id: managerId,
          reviewee_id: app.worker_id,
          rating,
        },
        { onConflict: "shift_id,reviewer_id,reviewee_id" }
      );

      if (reviewError) throw new Error(reviewError.message);

      // Recalculate rating_avg from all reviews for this worker
      const { data: allReviews } = await supabase
        .from("reviews")
        .select("rating")
        .eq("reviewee_id", app.worker_id);

      if (allReviews && allReviews.length > 0) {
        const sum = allReviews.reduce((acc, r) => acc + Number(r.rating), 0);
        const avg = Number((sum / allReviews.length).toFixed(2));
        await supabase
          .from("worker_profiles")
          .update({ rating_avg: avg, rating_count: allReviews.length })
          .eq("id", app.worker_id);
      }

      setRatingsMap((prev) => ({ ...prev, [app.worker_id]: rating }));
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Erro ao salvar avaliação."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-2 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-[#10B981]" />
        <span className="text-sm font-medium">Carregando turno...</span>
      </div>
    );
  }

  if (errorMessage || !shift) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] px-4 py-12 flex flex-col items-center justify-center text-center gap-4">
        <AlertCircle className="w-10 h-10 text-red-500" />
        <p className="text-base font-semibold text-[#0F172A]">
          {errorMessage ?? "Turno não encontrado."}
        </p>
        <Link
          href="/mercado/painel"
          className="h-12 px-6 rounded-xl bg-[#0F172A] text-white font-semibold text-sm flex items-center"
        >
          Voltar ao painel
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Cabeçalho */}
      <header className="w-full bg-[#0F172A] text-white print:hidden">
        <div className="max-w-lg mx-auto px-4 py-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Link
              href="/mercado/painel"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-200 hover:text-white"
            >
              <ArrowLeft className="w-5 h-5" />
              Painel
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadData(true)}
                disabled={isRefreshing}
                className="text-xs font-semibold text-slate-200 hover:text-white inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer disabled:opacity-70"
                title="Atualizar lista"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                />
                <span>Atualizar</span>
              </button>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/10 text-[#10B981]">
                {shift.spots_filled}/{shift.spots_total}{" "}
                {shift.spots_total === 1 ? "vaga preenchida" : "vagas preenchidas"}
              </span>
            </div>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold">{shift.role_needed}</h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 mt-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#10B981]" />
                  {formatDateBR(shift.shift_date)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#10B981]" />
                  {formatTimeShort(shift.start_time)} –{" "}
                  {formatTimeShort(shift.end_time)}
                </span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xl font-extrabold text-[#10B981]">
                {formatCurrency(Number(shift.pay_amount))}
              </div>
              <div className="text-[11px] text-slate-300">diária líquida</div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-5 flex flex-col gap-5 print:hidden">
        {/* Abas */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab("confirmed")}
            className={`h-12 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "confirmed"
                ? "bg-white text-[#0F172A] shadow-xs"
                : "text-slate-600 hover:text-[#0F172A]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
            Confirmados ({confirmedApps.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("compatible")}
            className={`h-12 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "compatible"
                ? "bg-white text-[#0F172A] shadow-xs"
                : "text-slate-600 hover:text-[#0F172A]"
            }`}
          >
            <Users className="w-4 h-4 text-[#0F172A]" />
            Compatíveis ({compatibleWorkers.length})
          </button>
        </div>

        {/* Seção 1: Confirmados no Turno */}
        {activeTab === "confirmed" ? (
          confirmedApps.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center flex flex-col items-center gap-2">
              <CheckCircle2 className="w-10 h-10 text-slate-300" />
              <h2 className="font-bold text-base text-[#0F172A]">
                Nenhum trabalhador confirmado ainda
              </h2>
              <p className="text-sm text-slate-500">
                Vá para a aba &quot;Compatíveis&quot; e chame profissionais no
                WhatsApp para preencher as vagas.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {confirmedApps.map((app) => {
                const worker = app.worker_profiles;
                const name = worker?.profiles?.full_name ?? "Trabalhador";
                const phone = worker?.profiles?.phone ?? "";
                const bairro = extractBairroFromBio(worker?.bio ?? null);
                const legalLabel =
                  LEGAL_LABELS[worker?.legal_status ?? ""] ??
                  worker?.legal_status ??
                  "Diária";
                const currentStar = ratingsMap[app.worker_id] ?? 0;
                const busy = actionLoadingId === app.id;
                const waUrl = phone
                  ? `https://wa.me/55${onlyDigits(phone)}?text=${encodeURIComponent(
                      `Olá ${name.split(" ")[0]}! Confirmando seu turno de ${shift.role_needed} no ${shift.stores?.business_name ?? "mercado"}.`
                    )}`
                  : null;

                return (
                  <article
                    key={app.id}
                    className="bg-white rounded-2xl border border-emerald-200 p-4 flex flex-col gap-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-base text-[#0F172A]">
                          {name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {Number(worker?.rating_avg ?? 0).toFixed(1)}
                          </span>
                          {bairro && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              {bairro}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                            {legalLabel}
                          </span>
                        </div>
                      </div>

                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        {app.status === "accepted"
                          ? "Confirmado"
                          : app.status === "checked_in"
                            ? "Em turno"
                            : "Concluído"}
                      </span>
                    </div>

                    {/* Ações conforme o status */}
                    {app.status === "accepted" && (
                      <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleCheckIn(app)}
                          disabled={busy}
                          className="w-full h-12 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          {busy ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                          Registrar Chegada (Check-in)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNoShow(app)}
                          disabled={busy}
                          className="w-full h-10 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <UserX className="w-4 h-4" />
                          Não Compareceu (Falta)
                        </button>
                      </div>
                    )}

                    {app.status === "checked_in" && (
                      <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-100">
                        <div className="text-xs text-slate-600 bg-[#F8FAFC] px-3 py-2 rounded-xl flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-[#10B981]" />
                          <span>
                            Chegada registrada às{" "}
                            <strong className="text-[#0F172A]">
                              {formatTimestampTime(app.check_in_at)}
                            </strong>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCheckOut(app)}
                          disabled={busy}
                          className="w-full h-12 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          {busy ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                          )}
                          Finalizar Turno (Check-out)
                        </button>
                      </div>
                    )}

                    {app.status === "completed" && (
                      <div className="flex flex-col gap-3 pt-2 border-t border-slate-100">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-xs font-bold text-slate-600">
                            Avalie o trabalhador (1 a 5 estrelas)
                          </span>
                          <div className="flex items-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => handleRateWorker(app, star)}
                                disabled={busy}
                                className="p-1.5 rounded-lg hover:bg-amber-50 cursor-pointer"
                                aria-label={`Avaliar com ${star} estrelas`}
                              >
                                <Star
                                  className={`w-7 h-7 ${
                                    star <= currentStar
                                      ? "fill-amber-400 text-amber-400"
                                      : "text-slate-300"
                                  }`}
                                />
                              </button>
                            ))}
                            {currentStar > 0 && (
                              <span className="text-xs font-bold text-amber-600 ml-1">
                                {currentStar}/5
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setReceiptApp(app)}
                          className="w-full h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <FileText className="w-4 h-4" />
                          Ver Comprovante
                        </button>
                      </div>
                    )}

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-11 rounded-xl border-2 border-[#10B981] text-emerald-700 hover:bg-emerald-50 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Chamar no WhatsApp
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )
        ) : compatibleWorkers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center flex flex-col items-center gap-2">
            <Users className="w-10 h-10 text-slate-300" />
            <h2 className="font-bold text-base text-[#0F172A]">
              Nenhum trabalhador compatível encontrado
            </h2>
            <p className="text-sm text-slate-500">
              Ainda não há profissionais cadastrados com a função{" "}
              <strong>{shift.role_needed}</strong>.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {compatibleWorkers.map((worker) => {
              const name = worker.profiles?.full_name ?? "Trabalhador";
              const bairro = extractBairroFromBio(worker.bio);
              const isSameNeighborhood =
                Boolean(storeNeighborhood) &&
                Boolean(bairro) &&
                bairro.toLowerCase().trim() === storeNeighborhood;
              const isAlreadyNotified = notifiedIds.has(worker.id);
              const legalLabel =
                LEGAL_LABELS[worker.legal_status] ?? worker.legal_status;

              return (
                <article
                  key={worker.id}
                  className={`bg-white rounded-2xl border p-4 flex flex-col gap-3 shadow-xs ${
                    isSameNeighborhood
                      ? "border-[#10B981] ring-1 ring-[#10B981]/20"
                      : "border-slate-200/80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-base text-[#0F172A]">
                          {name}
                        </h3>
                        {isSameNeighborhood && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Mesmo bairro
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {Number(worker.rating_avg ?? 0).toFixed(1)}
                        </span>
                        {bairro && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {bairro}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                          {legalLabel}
                        </span>
                      </div>
                    </div>

                    {isAlreadyNotified && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                        Chamado
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCallWhatsApp(worker)}
                    disabled={actionLoadingId === worker.id}
                    className="w-full h-12 rounded-xl bg-[#10B981] hover:bg-emerald-600 disabled:bg-emerald-400 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {actionLoadingId === worker.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <MessageCircle className="w-4 h-4" />
                    )}
                    <span>
                      {isAlreadyNotified
                        ? "Chamar novamente no WhatsApp"
                        : "Chamar no WhatsApp"}
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal de Comprovante */}
      {receiptApp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center justify-between print:hidden">
              <h2 className="text-lg font-extrabold text-[#0F172A]">
                Comprovante de Turno
              </h2>
              <button
                type="button"
                onClick={() => setReceiptApp(null)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                aria-label="Fechar comprovante"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 flex flex-col gap-2.5 text-sm">
              <div className="text-center pb-2 border-b border-slate-100">
                <div className="font-extrabold text-base text-[#0F172A]">
                  {shift.stores?.business_name}
                </div>
                {shift.stores?.cnpj && (
                  <div className="text-xs text-slate-500">
                    CNPJ: {shift.stores.cnpj}
                  </div>
                )}
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Trabalhador</span>
                <span className="font-bold text-[#0F172A] text-right">
                  {receiptApp.worker_profiles?.profiles?.full_name ?? "-"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">CPF / MEI</span>
                <span className="font-semibold text-[#0F172A] text-right">
                  {receiptApp.worker_profiles?.cnpj_mei ||
                    receiptApp.worker_profiles?.cpf ||
                    "Não informado"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Situação Legal</span>
                <span className="font-semibold text-[#0F172A] text-right">
                  {LEGAL_LABELS[
                    receiptApp.worker_profiles?.legal_status ?? ""
                  ] ?? "Diária avulsa"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Data</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatDateBR(shift.shift_date)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Check-in</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatTimestampTime(receiptApp.check_in_at)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Check-out</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatTimestampTime(receiptApp.check_out_at)}
                </span>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100 mt-1">
                <span className="font-bold text-[#0F172A]">Valor da Diária</span>
                <span className="text-xl font-extrabold text-[#10B981]">
                  {formatCurrency(Number(shift.pay_amount))}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full h-12 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer print:hidden"
            >
              <Printer className="w-4 h-4" />
              Imprimir / Salvar PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MercadoTurnoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-[#10B981]" />
          <span className="text-sm font-medium">Carregando turno...</span>
        </div>
      }
    >
      <MercadoTurnoContent />
    </Suspense>
  );
}
