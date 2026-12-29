"use client";

import { useEffect, useState, useCallback, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  RefreshCw,
  Star,
  Store,
  Users,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

type SubscriptionStatus = "trial" | "active" | "past_due";

interface StoreRow {
  id: string;
  business_name: string;
  neighborhood: string | null;
  city: string;
  subscription_status: SubscriptionStatus | null;
  profiles: {
    full_name: string;
    phone: string | null;
  } | null;
}

interface WorkerRow {
  id: string;
  legal_status: string;
  skills: string[];
  bio: string | null;
  rating_avg: number;
  profiles: {
    full_name: string;
    phone: string | null;
  } | null;
}

const SUB_ORDER: SubscriptionStatus[] = ["trial", "active", "past_due"];

const SUB_LABELS: Record<
  SubscriptionStatus,
  { label: string; className: string }
> = {
  trial: {
    label: "Trial (Teste)",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  active: {
    label: "Ativo",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  past_due: {
    label: "Pausado / Pendente",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

const LEGAL_LABELS: Record<string, string> = {
  diarista: "Diária avulsa",
  mei: "MEI ativo",
  intermitente: "Intermitente CLT",
};

function extractBairroFromBio(bio: string | null): string {
  if (!bio) return "";
  const match = bio.match(/Bairro:\s*([^|]+)/i);
  return match ? match[1].trim() : "";
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

const SESSION_KEY = "turnolocal_admin_auth";

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"stores" | "workers">("stores");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingStoreId, setUpdatingStoreId] = useState<string | null>(null);

  const [stores, setStores] = useState<StoreRow[]>([]);
  const [workers, setWorkers] = useState<WorkerRow[]>([]);
  const [openShiftsCount, setOpenShiftsCount] = useState(0);
  const [completedShiftsCount, setCompletedShiftsCount] = useState(0);

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage("Supabase não configurado neste ambiente.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [storesRes, workersRes, profilesRes, openRes, completedRes] =
        await Promise.all([
          supabase
            .from("stores")
            .select(
              "id, business_name, neighborhood, city, subscription_status, profiles:owner_id ( full_name, phone )"
            )
            .order("created_at", { ascending: false }),
          supabase
            .from("worker_profiles")
            .select("id, legal_status, skills, bio, rating_avg")
            .order("created_at", { ascending: false }),
          supabase.from("profiles").select("id, full_name, phone"),
          supabase
            .from("shifts")
            .select("id", { count: "exact", head: true })
            .in("status", ["open", "in_progress"]),
          supabase
            .from("shifts")
            .select("id", { count: "exact", head: true })
            .eq("status", "completed"),
        ]);

      if (storesRes.error) throw new Error(storesRes.error.message);
      if (workersRes.error) throw new Error(workersRes.error.message);
      if (profilesRes.error) throw new Error(profilesRes.error.message);

      const profileMap = new Map<
        string,
        { full_name: string; phone: string | null }
      >();
      for (const p of profilesRes.data ?? []) {
        profileMap.set(p.id, { full_name: p.full_name, phone: p.phone });
      }

      const mergedWorkers: WorkerRow[] = (workersRes.data ?? []).map((w) => ({
        id: w.id,
        legal_status: w.legal_status,
        skills: w.skills ?? [],
        bio: w.bio ?? null,
        rating_avg: w.rating_avg ?? 0,
        profiles: profileMap.get(w.id) ?? null,
      }));

      setStores((storesRes.data as unknown as StoreRow[]) ?? []);
      setWorkers(mergedWorkers);
      setOpenShiftsCount(openRes.count ?? 0);
      setCompletedShiftsCount(completedRes.count ?? 0);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Erro ao carregar dados."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY) === "true") {
      setIsAuthenticated(true);
      loadData();
    }
  }, [loadData]);

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(null);
    const expected = process.env.NEXT_PUBLIC_ADMIN_PASSWORD ?? "";

    if (!expected) {
      setAuthError(
        "Variável NEXT_PUBLIC_ADMIN_PASSWORD não configurada no .env.local."
      );
      return;
    }

    if (passwordInput === expected) {
      sessionStorage.setItem(SESSION_KEY, "true");
      setIsAuthenticated(true);
      setPasswordInput("");
      loadData();
    } else {
      setAuthError("Senha incorreta. Tente novamente.");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsAuthenticated(false);
  };

  const handleCycleSubscription = async (store: StoreRow) => {
    if (!supabase) return;
    const current: SubscriptionStatus = store.subscription_status ?? "trial";
    const nextIndex = (SUB_ORDER.indexOf(current) + 1) % SUB_ORDER.length;
    const nextStatus = SUB_ORDER[nextIndex];

    setUpdatingStoreId(store.id);
    try {
      const { error } = await supabase
        .from("stores")
        .update({ subscription_status: nextStatus })
        .eq("id", store.id);

      if (error) throw new Error(error.message);

      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id ? { ...s, subscription_status: nextStatus } : s
        )
      );
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Erro ao atualizar assinatura."
      );
    } finally {
      setUpdatingStoreId(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 p-6 flex flex-col gap-5 shadow-sm">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-14 h-14 rounded-2xl bg-[#0F172A] text-[#10B981] flex items-center justify-center">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-extrabold text-[#0F172A]">
              Painel Administrativo
            </h1>
            <p className="text-xs text-slate-500">
              Digite a senha de administrador para continuar.
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="password"
              placeholder="Senha do admin"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              required
              className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
            />

            {authError && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Entrar
            </button>
          </form>

          <Link
            href="/"
            className="text-center text-xs font-semibold text-slate-500 hover:text-[#0F172A] inline-flex items-center justify-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar ao início
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="w-full bg-[#0F172A] text-white">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-base">
            <span>TurnoLocal</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#10B981] text-white">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Atualizar
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 flex flex-col gap-6">
        {errorMessage && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 4 Cards de Resumo */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-1 shadow-xs">
            <Users className="w-5 h-5 text-[#10B981]" />
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1">
              {workers.length}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Trabalhadores
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-1 shadow-xs">
            <Store className="w-5 h-5 text-[#0F172A]" />
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1">
              {stores.length}
            </div>
            <div className="text-xs text-slate-500 font-medium">Mercados</div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-1 shadow-xs">
            <CalendarClock className="w-5 h-5 text-amber-500" />
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1">
              {openShiftsCount}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Turnos abertos
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-1 shadow-xs">
            <CalendarCheck className="w-5 h-5 text-[#10B981]" />
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1">
              {completedShiftsCount}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Turnos concluídos
            </div>
          </div>
        </section>

        {/* Abas */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab("stores")}
            className={`h-12 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === "stores"
                ? "bg-white text-[#0F172A] shadow-xs"
                : "text-slate-600 hover:text-[#0F172A]"
            }`}
          >
            <Store className="w-4 h-4" />
            Mercados ({stores.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("workers")}
            className={`h-12 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === "workers"
                ? "bg-white text-[#0F172A] shadow-xs"
                : "text-slate-600 hover:text-[#0F172A]"
            }`}
          >
            <Users className="w-4 h-4" />
            Trabalhadores ({workers.length})
          </button>
        </div>

        {/* Lista da aba ativa */}
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col items-center gap-2 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#10B981]" />
            <span className="text-sm">Carregando dados...</span>
          </div>
        ) : activeTab === "stores" ? (
          stores.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Nenhum mercado cadastrado ainda.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {stores.map((store) => {
                const subStatus: SubscriptionStatus =
                  store.subscription_status ?? "trial";
                const subMeta = SUB_LABELS[subStatus] ?? SUB_LABELS.trial;
                const phone = store.profiles?.phone ?? "";
                return (
                  <article
                    key={store.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-base text-[#0F172A]">
                          {store.business_name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                          {store.neighborhood && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              {store.neighborhood}
                            </span>
                          )}
                          <span>
                            Gerente: {store.profiles?.full_name ?? "-"}
                          </span>
                          {phone && <span>{phone}</span>}
                        </div>
                      </div>

                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${subMeta.className}`}
                      >
                        {subMeta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleCycleSubscription(store)}
                        disabled={updatingStoreId === store.id}
                        className="flex-1 h-11 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {updatingStoreId === store.id && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        Alternar status ({subStatus})
                      </button>

                      {phone && (
                        <a
                          href={`https://wa.me/55${onlyDigits(phone)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-11 px-4 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" />
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : workers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Nenhum trabalhador cadastrado ainda.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {workers.map((worker) => {
              const name = worker.profiles?.full_name ?? "Trabalhador";
              const phone = worker.profiles?.phone ?? "";
              const bairro = extractBairroFromBio(worker.bio);
              const legalLabel =
                LEGAL_LABELS[worker.legal_status] ?? worker.legal_status;

              return (
                <article
                  key={worker.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base text-[#0F172A]">
                        {name}
                      </h3>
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
                  </div>

                  {worker.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {worker.skills.map((skill) => (
                        <span
                          key={skill}
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {phone && (
                    <a
                      href={`https://wa.me/55${onlyDigits(phone)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-11 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Chamar no WhatsApp ({phone})
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
