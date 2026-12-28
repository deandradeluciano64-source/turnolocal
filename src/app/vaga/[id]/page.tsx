"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Store,
  Users,
  Zap,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface StoreWithManager {
  id: string;
  business_name: string;
  neighborhood: string | null;
  address: string;
  city: string;
  owner_id: string;
  profiles?: {
    full_name: string;
    phone: string | null;
  } | null;
}

interface ShiftPublic {
  id: string;
  role_needed: string;
  description: string | null;
  shift_date: string;
  start_time: string;
  end_time: string;
  pay_amount: number;
  spots_total: number;
  spots_filled: number;
  status: string;
  stores: StoreWithManager | null;
}

function formatWhatsApp(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatDateBR(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatTimeShort(timeStr: string): string {
  return timeStr.slice(0, 5);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function VagaPublicaContent() {
  const params = useParams<{ id: string }>();
  const shiftId = params?.id;

  const [shift, setShift] = useState<ShiftPublic | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [whatsapp, setWhatsapp] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [workerNotFound, setWorkerNotFound] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);

  useEffect(() => {
    if (!shiftId) return;

    const fetchShift = async () => {
      if (!isSupabaseConfigured || !supabase) {
        setLoadError("Banco de dados não configurado neste ambiente.");
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("shifts")
          .select(
            `id, role_needed, description, shift_date, start_time, end_time, pay_amount, spots_total, spots_filled, status,
             stores ( id, business_name, neighborhood, address, city, owner_id, profiles:owner_id ( full_name, phone ) )`
          )
          .eq("id", shiftId)
          .single();

        if (error || !data) {
          throw new Error(error?.message ?? "Vaga não encontrada.");
        }

        setShift(data as unknown as ShiftPublic);
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : "Erro ao carregar a vaga."
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchShift();
  }, [shiftId]);

  const handleAccept = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setWorkerNotFound(false);

    if (!shift || !supabase) return;

    const digits = onlyDigits(whatsapp);
    if (digits.length < 10) {
      setFormError("Informe seu WhatsApp cadastrado com DDD.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Verifica se o WhatsApp existe em profiles com role = 'worker'
      const { data: workerProfile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, phone")
        .eq("role", "worker")
        .eq("phone", whatsapp.trim())
        .maybeSingle();

      if (profileError) {
        throw new Error(profileError.message);
      }

      if (!workerProfile) {
        setWorkerNotFound(true);
        return;
      }

      // 2. Verifica novamente se ainda há vaga
      const { data: latestShift, error: latestError } = await supabase
        .from("shifts")
        .select("spots_total, spots_filled, status")
        .eq("id", shift.id)
        .single();

      if (latestError || !latestShift) {
        throw new Error("Não foi possível validar a disponibilidade da vaga.");
      }

      if (
        latestShift.status !== "open" ||
        latestShift.spots_filled >= latestShift.spots_total
      ) {
        setShift((prev) =>
          prev
            ? {
                ...prev,
                spots_filled: latestShift.spots_filled,
                status: latestShift.status,
              }
            : prev
        );
        setFormError("Esta vaga acabou de ser preenchida.");
        return;
      }

      // 3. Salva/atualiza shift_applications com status = 'accepted'
      const { error: appError } = await supabase
        .from("shift_applications")
        .upsert(
          {
            shift_id: shift.id,
            worker_id: workerProfile.id,
            status: "accepted",
            accepted_at: new Date().toISOString(),
          },
          { onConflict: "shift_id,worker_id" }
        );

      if (appError) {
        throw new Error(appError.message);
      }

      // 4. Incrementa spots_filled e fecha o turno se atingir spots_total
      const newFilled = latestShift.spots_filled + 1;
      const newStatus =
        newFilled >= latestShift.spots_total ? "filled" : "open";

      const { error: updateShiftError } = await supabase
        .from("shifts")
        .update({
          spots_filled: newFilled,
          status: newStatus,
        })
        .eq("id", shift.id);

      if (updateShiftError) {
        throw new Error(updateShiftError.message);
      }

      setShift((prev) =>
        prev ? { ...prev, spots_filled: newFilled, status: newStatus } : prev
      );
      setIsConfirmed(true);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Erro ao aceitar o turno."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-2 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-[#10B981]" />
        <span className="text-sm font-medium">Carregando vaga...</span>
      </div>
    );
  }

  if (loadError || !shift) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] px-4 py-12 flex flex-col items-center justify-center text-center gap-4">
        <AlertCircle className="w-10 h-10 text-red-500" />
        <h1 className="text-xl font-bold text-[#0F172A]">
          {loadError ?? "Vaga não encontrada."}
        </h1>
        <Link
          href="/"
          className="h-12 px-6 rounded-xl bg-[#0F172A] text-white font-semibold text-sm flex items-center"
        >
          Ir para o início
        </Link>
      </div>
    );
  }

  const remainingSpots = Math.max(0, shift.spots_total - shift.spots_filled);
  const isFull =
    shift.status !== "open" || shift.spots_filled >= shift.spots_total;
  const managerPhone = shift.stores?.profiles?.phone ?? "";
  const managerWaUrl = managerPhone
    ? `https://wa.me/55${onlyDigits(managerPhone)}?text=${encodeURIComponent(
        `Olá! Acabei de aceitar o turno de ${shift.role_needed} no ${shift.stores?.business_name ?? "mercado"} dia ${formatDateBR(shift.shift_date)}.`
      )}`
    : null;

  if (isConfirmed) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
        <main className="flex-1 w-full max-w-lg mx-auto px-4 py-12 flex flex-col items-center justify-center text-center gap-5">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-[#10B981] flex items-center justify-center">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <h1 className="text-3xl font-extrabold text-[#0F172A]">
            Turno Garantido!
          </h1>

          <p className="text-base text-slate-600 max-w-sm leading-relaxed">
            Sua vaga de <strong>{shift.role_needed}</strong> no{" "}
            <strong>{shift.stores?.business_name}</strong> está confirmada para{" "}
            <strong>{formatDateBR(shift.shift_date)}</strong> das{" "}
            <strong>{formatTimeShort(shift.start_time)}</strong> às{" "}
            <strong>{formatTimeShort(shift.end_time)}</strong>.
          </p>

          <div className="w-full bg-white rounded-2xl border border-slate-200 p-4 text-left flex flex-col gap-1.5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#10B981]" />
              Endereço completo do mercado
            </span>
            <p className="font-bold text-base text-[#0F172A]">
              {shift.stores?.address}
            </p>
            <p className="text-sm text-slate-600">
              {shift.stores?.neighborhood}
              {shift.stores?.city ? ` — ${shift.stores.city}` : ""}
            </p>
          </div>

          {managerWaUrl && (
            <a
              href={managerWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              Falar com o gerente no WhatsApp
            </a>
          )}

          <Link
            href="/"
            className="text-sm font-semibold text-slate-600 hover:text-[#0F172A]"
          >
            Voltar para o início
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Cabeçalho simples */}
      <header className="w-full bg-white border-b border-slate-200/80">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-base">
            <span className="w-8 h-8 rounded-lg bg-[#0F172A] text-[#10B981] flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </span>
            <span>TurnoLocal</span>
          </div>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            Convite de turno
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6 flex flex-col gap-5">
        {/* Card principal da vaga */}
        <section className="bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-col gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-[#10B981] flex items-center justify-center shrink-0">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-extrabold text-xl text-[#0F172A] leading-tight">
                {shift.stores?.business_name ?? "Estabelecimento"}
              </h1>
              {shift.stores?.neighborhood && (
                <p className="text-sm text-slate-600 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-4 h-4 text-[#10B981]" />
                  Bairro {shift.stores.neighborhood}
                </p>
              )}
            </div>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Função
              </span>
              <div className="text-lg font-extrabold text-[#0F172A]">
                {shift.role_needed}
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Valor líquido
              </span>
              <div className="text-2xl font-extrabold text-[#10B981]">
                {formatCurrency(Number(shift.pay_amount))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-[#F8FAFC] rounded-xl p-3 border border-slate-100">
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Data
              </span>
              <div className="font-bold text-[#0F172A] mt-0.5">
                {formatDateBR(shift.shift_date)}
              </div>
            </div>
            <div className="bg-[#F8FAFC] rounded-xl p-3 border border-slate-100">
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Horário
              </span>
              <div className="font-bold text-[#0F172A] mt-0.5">
                {formatTimeShort(shift.start_time)} –{" "}
                {formatTimeShort(shift.end_time)}
              </div>
            </div>
          </div>

          {shift.description && (
            <div className="text-sm text-slate-700 bg-[#F8FAFC] rounded-xl p-3.5 border border-slate-100 leading-relaxed">
              {shift.description}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-sm">
            <span className="text-slate-600 flex items-center gap-1.5 font-medium">
              <Users className="w-4 h-4 text-[#0F172A]" />
              Disponibilidade
            </span>
            <span
              className={`font-bold ${
                isFull ? "text-red-600" : "text-[#10B981]"
              }`}
            >
              {isFull
                ? "Esgotado"
                : `${remainingSpots} ${
                    remainingSpots === 1 ? "vaga restante" : "vagas restantes"
                  }`}
            </span>
          </div>
        </section>

        {/* Estado lotado ou formulário de aceite */}
        {isFull ? (
          <section className="bg-white rounded-2xl border border-red-200 p-6 text-center flex flex-col items-center gap-3">
            <AlertCircle className="w-10 h-10 text-red-500" />
            <h2 className="text-xl font-extrabold text-[#0F172A]">
              Vaga já preenchida
            </h2>
            <p className="text-sm text-slate-600">
              Este turno já completou todas as vagas. Mantenha seu cadastro
              atualizado para receber os próximos alertas primeiro.
            </p>
            <Link
              href="/cadastro-trabalhador"
              className="mt-1 w-full h-12 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center transition-colors"
            >
              Atualizar meu cadastro
            </Link>
          </section>
        ) : (
          <form
            onSubmit={handleAccept}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-4 shadow-xs"
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="workerWhatsapp"
                className="text-sm font-bold text-[#0F172A]"
              >
                Digite seu WhatsApp cadastrado para aceitar
              </label>
              <input
                id="workerWhatsapp"
                type="tel"
                inputMode="numeric"
                placeholder="(42) 99999-9999"
                value={whatsapp}
                onChange={(e) => {
                  setWhatsapp(formatWhatsApp(e.target.value));
                  setWorkerNotFound(false);
                }}
                required
                className="w-full h-14 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-lg font-semibold text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            {workerNotFound && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-sm text-amber-800 flex flex-col gap-2">
                <p>
                  Não encontramos este WhatsApp cadastrado como trabalhador.
                  Faça seu cadastro rápido em menos de 2 minutos:
                </p>
                <Link
                  href={`/cadastro-trabalhador?redirect=/vaga/${shift.id}`}
                  className="font-bold text-[#0F172A] underline"
                >
                  Ir para o cadastro rápido →
                </Link>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2 text-sm text-red-700"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 disabled:bg-emerald-400 active:scale-[0.99] text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Confirmando vaga...</span>
                </>
              ) : (
                <span>Aceitar Turno Agora</span>
              )}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

export default function VagaPublicaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-[#10B981]" />
          <span className="text-sm font-medium">Carregando vaga...</span>
        </div>
      }
    >
      <VagaPublicaContent />
    </Suspense>
  );
}
