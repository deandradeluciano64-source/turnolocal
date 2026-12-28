"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Briefcase,
  Calendar,
  Clock,
  FileText,
  Gift,
  Loader2,
  Minus,
  Plus,
  Users,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

const ROLE_OPTIONS = [
  "Caixa",
  "Repositor",
  "Empacotador",
  "Padaria/Açougue",
  "Limpeza",
  "Entregador",
] as const;

const BENEFIT_OPTIONS = [
  "Refeição no local",
  "Vale Transporte",
  "Lanche",
] as const;

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function NovoTurnoPage() {
  const router = useRouter();
  const [storeId, setStoreId] = useState<string | null>(null);

  const [roleNeeded, setRoleNeeded] = useState<string>("");
  const [shiftDate, setShiftDate] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("08:00");
  const [endTime, setEndTime] = useState<string>("16:00");
  const [payAmount, setPayAmount] = useState<string>("110,00");
  const [benefits, setBenefits] = useState<string[]>([]);
  const [spotsTotal, setSpotsTotal] = useState<number>(1);
  const [notes, setNotes] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const savedStoreId = localStorage.getItem("store_id");
    if (!savedStoreId) {
      router.replace("/mercado/login");
      return;
    }
    setStoreId(savedStoreId);
    setShiftDate(getTodayDateString());
  }, [router]);

  const toggleBenefit = (benefit: string) => {
    setBenefits((prev) =>
      prev.includes(benefit)
        ? prev.filter((item) => item !== benefit)
        : [...prev, benefit]
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!storeId) {
      setErrorMessage("Sessão da loja não encontrada. Entre novamente.");
      return;
    }

    if (!roleNeeded) {
      setErrorMessage("Selecione a função necessária para o turno.");
      return;
    }

    if (!shiftDate || !startTime || !endTime) {
      setErrorMessage("Informe a data e os horários de início e término.");
      return;
    }

    const parsedPay = parseFloat(payAmount.replace(/\./g, "").replace(",", "."));
    if (Number.isNaN(parsedPay) || parsedPay <= 0) {
      setErrorMessage("Informe um valor líquido válido (ex: 110,00).");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage(
        "O banco de dados Supabase ainda não está configurado neste ambiente."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const descriptionParts: string[] = [];
      if (benefits.length > 0) {
        descriptionParts.push(`Benefícios: ${benefits.join(", ")}`);
      }
      if (notes.trim()) {
        descriptionParts.push(`Observação: ${notes.trim()}`);
      }

      const { data: newShift, error } = await supabase
        .from("shifts")
        .insert({
          store_id: storeId,
          title: `Turno de ${roleNeeded}`,
          role_needed: roleNeeded,
          description: descriptionParts.length > 0 ? descriptionParts.join(" | ") : null,
          legal_status: "diarista",
          status: "open",
          shift_date: shiftDate,
          start_time: startTime,
          end_time: endTime,
          pay_amount: parsedPay,
          spots_total: spotsTotal,
          spots_filled: 0,
        })
        .select("id")
        .single();

      if (error || !newShift) {
        throw new Error(error?.message ?? "Erro ao criar turno.");
      }

      router.push(`/mercado/turno/${newShift.id}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Erro ao salvar o turno."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="w-full bg-white border-b border-slate-200/80 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            href="/mercado/painel"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:text-[#10B981] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Painel
          </Link>
          <span className="text-sm font-bold text-[#0F172A]">
            Abrir Novo Turno
          </span>
          <div className="w-12" />
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6 pb-12">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {/* Função */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs">
            <div className="flex items-center gap-2 font-bold text-base text-[#0F172A]">
              <Briefcase className="w-5 h-5 text-[#10B981]" />
              <h2>Função necessária</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((role) => {
                const selected = roleNeeded === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setRoleNeeded(role)}
                    className={`h-12 px-4 rounded-xl border-2 text-sm font-semibold transition-all cursor-pointer ${
                      selected
                        ? "border-[#10B981] bg-[#10B981] text-white"
                        : "border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Data e horários */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-4 shadow-xs">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="shiftDate"
                className="text-sm font-bold text-[#0F172A] flex items-center gap-2"
              >
                <Calendar className="w-4 h-4 text-[#10B981]" />
                Data do turno
              </label>
              <input
                id="shiftDate"
                type="date"
                value={shiftDate}
                onChange={(e) => setShiftDate(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="startTime"
                  className="text-sm font-semibold text-[#0F172A] flex items-center gap-1.5"
                >
                  <Clock className="w-4 h-4 text-[#10B981]" />
                  Início
                </label>
                <input
                  id="startTime"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  className="w-full h-12 px-3 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="endTime"
                  className="text-sm font-semibold text-[#0F172A] flex items-center gap-1.5"
                >
                  <Clock className="w-4 h-4 text-[#10B981]" />
                  Término
                </label>
                <input
                  id="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                  className="w-full h-12 px-3 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
                />
              </div>
            </div>
          </section>

          {/* Valor e Vagas */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-4 shadow-xs">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="payAmount"
                className="text-sm font-bold text-[#0F172A] flex items-center gap-2"
              >
                <Banknote className="w-5 h-5 text-[#10B981]" />
                Valor líquido do turno (R$)
              </label>
              <input
                id="payAmount"
                type="text"
                inputMode="decimal"
                placeholder="110,00"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
                className="w-full h-14 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-xl font-bold text-[#10B981] focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
                <Users className="w-5 h-5 text-[#10B981]" />
                <span>Quantidade de vagas</span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSpotsTotal((prev) => Math.max(1, prev - 1))}
                  className="w-11 h-11 rounded-xl border-2 border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  aria-label="Diminuir vagas"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <span className="w-6 text-center text-lg font-extrabold text-[#0F172A]">
                  {spotsTotal}
                </span>
                <button
                  type="button"
                  onClick={() => setSpotsTotal((prev) => Math.min(20, prev + 1))}
                  className="w-11 h-11 rounded-xl border-2 border-[#10B981] bg-emerald-50 hover:bg-emerald-100 text-[#10B981] flex items-center justify-center cursor-pointer"
                  aria-label="Aumentar vagas"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
          </section>

          {/* Benefícios */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-base text-[#0F172A]">
                <Gift className="w-5 h-5 text-[#10B981]" />
                <h2>Benefícios</h2>
              </div>
              <span className="text-xs text-slate-500">Opcional</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {BENEFIT_OPTIONS.map((benefit) => {
                const selected = benefits.includes(benefit);
                return (
                  <button
                    key={benefit}
                    type="button"
                    onClick={() => toggleBenefit(benefit)}
                    className={`h-11 px-4 rounded-full border-2 text-sm font-semibold transition-all cursor-pointer ${
                      selected
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {benefit}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Observação */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-2 shadow-xs">
            <div className="flex items-center justify-between">
              <label
                htmlFor="notes"
                className="flex items-center gap-2 font-bold text-base text-[#0F172A]"
              >
                <FileText className="w-5 h-5 text-[#10B981]" />
                Observação rápida
              </label>
              <span className="text-xs text-slate-500">Opcional</span>
            </div>
            <textarea
              id="notes"
              rows={3}
              placeholder="Ex.: Ir de calça jeans e tênis fechado"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981] resize-none"
            />
          </section>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-sm text-red-700"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 disabled:bg-emerald-400 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Publicando turno...</span>
              </>
            ) : (
              <span>Publicar turno</span>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
