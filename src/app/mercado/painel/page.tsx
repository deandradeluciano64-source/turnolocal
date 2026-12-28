"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  Loader2,
  LogOut,
  MapPin,
  Plus,
  Store,
  Users,
  ArrowRight,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface ShiftRow {
  id: string;
  title: string;
  role_needed: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  pay_amount: number;
  spots_total: number;
  spots_filled: number;
  status: "open" | "filled" | "in_progress" | "completed" | "cancelled";
}

const STATUS_CONFIG: Record<
  ShiftRow["status"],
  { label: string; className: string }
> = {
  open: {
    label: "Aberto",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  filled: {
    label: "Preenchido",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  in_progress: {
    label: "Em andamento",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  completed: {
    label: "Concluído",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  cancelled: {
    label: "Cancelado",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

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

export default function MercadoPainelPage() {
  const router = useRouter();
  const [storeName, setStoreName] = useState("Meu Mercado");
  const [storeNeighborhood, setStoreNeighborhood] = useState("");
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const storeId = localStorage.getItem("store_id");
    const savedName = localStorage.getItem("store_name");
    const savedNeighborhood = localStorage.getItem("store_neighborhood");

    if (!storeId) {
      router.replace("/mercado/login");
      return;
    }

    if (savedName) setStoreName(savedName);
    if (savedNeighborhood) setStoreNeighborhood(savedNeighborhood);

    const fetchShifts = async () => {
      if (!isSupabaseConfigured || !supabase) {
        setErrorMessage("Supabase não configurado neste ambiente.");
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("shifts")
          .select(
            "id, title, role_needed, shift_date, start_time, end_time, pay_amount, spots_total, spots_filled, status"
          )
          .eq("store_id", storeId)
          .order("created_at", { ascending: false });

        if (error) {
          throw new Error(error.message);
        }

        setShifts((data as ShiftRow[]) ?? []);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Erro ao carregar turnos."
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchShifts();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("store_id");
    localStorage.removeItem("manager_id");
    localStorage.removeItem("store_name");
    localStorage.removeItem("store_neighborhood");
    router.push("/mercado/login");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Cabeçalho */}
      <header className="w-full bg-[#0F172A] text-white">
        <div className="max-w-lg mx-auto px-4 py-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white/10 text-[#10B981] flex items-center justify-center shrink-0">
                <Store className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h1 className="font-bold text-lg leading-tight truncate">
                  {storeName}
                </h1>
                {storeNeighborhood && (
                  <p className="text-xs text-slate-300 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#10B981]" />
                    {storeNeighborhood}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>

          <Link
            href="/mercado/novo-turno"
            className="w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Abrir Novo Turno</span>
          </Link>
        </div>
      </header>

      {/* Lista de turnos */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F172A]">Meus turnos</h2>
          <span className="text-xs font-semibold text-slate-500">
            {shifts.length} {shifts.length === 1 ? "turno" : "turnos"}
          </span>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col items-center gap-2 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#10B981]" />
            <span className="text-sm">Carregando turnos...</span>
          </div>
        ) : errorMessage ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        ) : shifts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#0F172A]">
                Nenhum turno aberto ainda
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Toque em &quot;+ Abrir Novo Turno&quot; acima para chamar
                trabalhadores para a sua loja.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {shifts.map((shift) => {
              const status = STATUS_CONFIG[shift.status] ?? STATUS_CONFIG.open;
              return (
                <article
                  key={shift.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base text-[#0F172A]">
                        {shift.role_needed}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatDateBR(shift.shift_date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {formatTimeShort(shift.start_time)} –{" "}
                          {formatTimeShort(shift.end_time)}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full border shrink-0 ${status.className}`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="text-lg font-extrabold text-[#10B981]">
                      {formatCurrency(Number(shift.pay_amount))}
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {shift.spots_filled}/{shift.spots_total}{" "}
                        {shift.spots_total === 1 ? "vaga" : "vagas"}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/mercado/turno/${shift.id}`}
                    className="w-full h-12 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Ver Candidatos / Disparar</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
