"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Calendar,
  Car,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldCheck,
  User,
  Wallet,
} from "lucide-react";

type LegalStatusValue = "diarista" | "mei" | "intermitente";

const TRANSPORT_OPTIONS = ["A pé", "Ônibus", "Moto/Carro próprio"] as const;

const ROLE_OPTIONS = [
  "Caixa",
  "Repositor",
  "Empacotador",
  "Padaria/Açougue",
  "Limpeza",
  "Entregador",
] as const;

const DAY_OPTIONS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;

const LEGAL_STATUS_OPTIONS: {
  value: LegalStatusValue;
  label: string;
  description: string;
}[] = [
  {
    value: "diarista",
    label: "Diária avulsa",
    description: "Recebimento por turno trabalhado",
  },
  {
    value: "mei",
    label: "Tenho MEI ativo",
    description: "Posso emitir nota de serviço se precisar",
  },
  {
    value: "intermitente",
    label: "Aceito Contrato Intermitente CLT",
    description: "Trabalho convocado com registro formal",
  },
];

function formatWhatsApp(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export default function CadastroTrabalhadorPage() {
  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [city, setCity] = useState("Guarapuava");
  const [neighborhood, setNeighborhood] = useState("");
  const [transport, setTransport] = useState<string>("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [legalStatus, setLegalStatus] = useState<LegalStatusValue>("diarista");
  const [pixKey, setPixKey] = useState("");
  const [lgpdConsent, setLgpdConsent] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    return params.get("redirect");
  });

  const toggleItem = (
    item: string,
    current: string[],
    setter: (value: string[]) => void
  ) => {
    if (current.includes(item)) {
      setter(current.filter((i) => i !== item));
    } else {
      setter([...current, item]);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim()) {
      setErrorMessage("Por favor, informe seu nome completo.");
      return;
    }

    const phoneDigits = whatsapp.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      setErrorMessage("Informe um número de WhatsApp válido com DDD.");
      return;
    }

    if (!city.trim() || !neighborhood.trim()) {
      setErrorMessage("Informe sua cidade e o bairro onde você mora.");
      return;
    }

    if (!transport) {
      setErrorMessage("Selecione seu meio de transporte principal.");
      return;
    }

    if (selectedRoles.length === 0) {
      setErrorMessage("Escolha pelo menos uma função que você sabe fazer.");
      return;
    }

    if (selectedDays.length === 0) {
      setErrorMessage("Selecione pelo menos um dia da semana disponível.");
      return;
    }

    if (!lgpdConsent) {
      setErrorMessage(
        "Você precisa concordar com o aviso de privacidade (LGPD) para concluir o cadastro."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const bioSummary = [
        `Bairro: ${neighborhood.trim()}`,
        `Transporte: ${transport}`,
        `Dias: ${selectedDays.join(", ")}`,
      ].join(" | ");

      const response = await fetch("/api/workers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: whatsapp.trim(),
          legal_status: legalStatus,
          skills: selectedRoles,
          bio: bioSummary,
          pix_key: pixKey.trim() || null,
          city: city.trim(),
          state: "PR",
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Erro ao salvar cadastro.");
      }

      setIsSuccess(true);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível concluir seu cadastro agora.";
      setErrorMessage(`Erro ao salvar cadastro: ${message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
        <header className="w-full bg-white border-b border-slate-200/80">
          <div className="max-w-lg mx-auto px-4 h-16 flex items-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A]"
            >
              <ArrowLeft className="w-4 h-4" />
              Início
            </Link>
          </div>
        </header>

        <main className="flex-1 w-full max-w-lg mx-auto px-4 py-12 flex flex-col items-center justify-center text-center gap-5">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-[#10B981] flex items-center justify-center">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            Cadastro realizado com sucesso!
          </h1>

          <p className="text-base text-slate-600 leading-relaxed max-w-sm">
            Tudo certo, <strong className="text-[#0F172A]">{fullName}</strong>!
            Você já está na fila de alertas de turnos em{" "}
            <strong className="text-[#0F172A]">{city}</strong>. Assim que surgir
            uma vaga no seu perfil, avisaremos no WhatsApp{" "}
            <strong className="text-[#0F172A]">{whatsapp}</strong>.
          </p>

          {redirectUrl ? (
            <Link
              href={redirectUrl}
              className="mt-2 w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-base flex items-center justify-center shadow-sm transition-colors"
            >
              Voltar para a Vaga e Aceitar
            </Link>
          ) : (
            <Link
              href="/"
              className="mt-2 w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-base flex items-center justify-center shadow-sm transition-colors"
            >
              Voltar para a página inicial
            </Link>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Cabeçalho */}
      <header className="w-full bg-white border-b border-slate-200/80 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:text-[#10B981] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Voltar
          </Link>
          <span className="text-sm font-bold text-[#0F172A]">
            Cadastro rápido
          </span>
          <div className="w-14" />
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6 pb-12">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Quero fazer turnos extras
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Preencha seus dados em menos de 2 minutos para receber alertas de
            diárias no WhatsApp.
          </p>
        </div>

        <div className="mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5 text-sm text-emerald-900">
          <MapPin className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
          <p className="leading-snug">
            <strong>Atenção:</strong> No momento, o TurnoLocal atende
            exclusivamente moradores e estabelecimentos de{" "}
            <strong>Guarapuava - PR</strong>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {/* Bloco 1: Dados pessoais */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-4 shadow-xs">
            <div className="flex items-center gap-2 text-[#0F172A] font-bold text-base">
              <User className="w-5 h-5 text-[#10B981]" />
              <h2>Seus dados</h2>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="fullName"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Nome completo
              </label>
              <input
                id="fullName"
                type="text"
                placeholder="Ex.: Maria da Silva"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="whatsapp"
                className="text-sm font-semibold text-[#0F172A]"
              >
                WhatsApp
              </label>
              <input
                id="whatsapp"
                type="tel"
                inputMode="numeric"
                placeholder="(42) 99999-9999"
                value={whatsapp}
                onChange={(e) => setWhatsapp(formatWhatsApp(e.target.value))}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>
          </section>

          {/* Bloco 2: Localização */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-4 shadow-xs">
            <div className="flex items-center gap-2 text-[#0F172A] font-bold text-base">
              <MapPin className="w-5 h-5 text-[#10B981]" />
              <h2>Onde você mora</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="city"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Cidade
                </label>
                <input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="neighborhood"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Bairro
                </label>
                <input
                  id="neighborhood"
                  type="text"
                  placeholder="Ex.: Centro"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  required
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
                />
              </div>
            </div>
          </section>

          {/* Bloco 3: Meio de transporte */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs">
            <div className="flex items-center gap-2 text-[#0F172A] font-bold text-base">
              <Car className="w-5 h-5 text-[#10B981]" />
              <h2>Meio de transporte</h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {TRANSPORT_OPTIONS.map((option) => {
                const selected = transport === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTransport(option)}
                    className={`w-full h-12 px-4 rounded-xl border-2 text-sm font-semibold text-left transition-all ${
                      selected
                        ? "border-[#10B981] bg-emerald-50 text-[#0F172A]"
                        : "border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Bloco 4: Funções */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#0F172A] font-bold text-base">
                <Briefcase className="w-5 h-5 text-[#10B981]" />
                <h2>Funções que sabe fazer</h2>
              </div>
              <span className="text-xs text-slate-500">Várias opções</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((role) => {
                const selected = selectedRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() =>
                      toggleItem(role, selectedRoles, setSelectedRoles)
                    }
                    className={`h-11 px-4 rounded-full border-2 text-sm font-semibold transition-all ${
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

          {/* Bloco 5: Dias disponíveis */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#0F172A] font-bold text-base">
                <Calendar className="w-5 h-5 text-[#10B981]" />
                <h2>Dias disponíveis</h2>
              </div>
              <span className="text-xs text-slate-500">Seg a Dom</span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {DAY_OPTIONS.map((day) => {
                const selected = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      toggleItem(day, selectedDays, setSelectedDays)
                    }
                    className={`h-12 rounded-xl border-2 text-sm font-bold transition-all ${
                      selected
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Bloco 6: Situação legal */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs">
            <div className="flex items-center gap-2 text-[#0F172A] font-bold text-base">
              <ShieldCheck className="w-5 h-5 text-[#10B981]" />
              <h2>Situação legal</h2>
            </div>

            <div className="flex flex-col gap-2.5">
              {LEGAL_STATUS_OPTIONS.map((option) => {
                const selected = legalStatus === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setLegalStatus(option.value)}
                    className={`w-full p-3.5 rounded-xl border-2 text-left transition-all ${
                      selected
                        ? "border-[#10B981] bg-emerald-50"
                        : "border-slate-200 bg-[#F8FAFC] hover:border-slate-300"
                    }`}
                  >
                    <div className="font-bold text-sm text-[#0F172A]">
                      {option.label}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {option.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Bloco 7: Chave Pix (opcional) */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#0F172A] font-bold text-base">
                <Wallet className="w-5 h-5 text-[#10B981]" />
                <h2>Chave Pix</h2>
              </div>
              <span className="text-xs text-slate-500">Opcional</span>
            </div>

            <input
              id="pixKey"
              type="text"
              placeholder="CPF, celular, e-mail ou chave aleatória"
              value={pixKey}
              onChange={(e) => setPixKey(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
            />
          </section>

          {/* Consentimento LGPD */}
          <label className="flex items-start gap-2.5 px-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={lgpdConsent}
              onChange={(e) => setLgpdConsent(e.target.checked)}
              required
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#10B981] focus:ring-[#10B981] shrink-0"
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              Concordo com o uso e compartilhamento do meu WhatsApp
              exclusivamente entre estabelecimentos e trabalhadores cadastrados
              no TurnoLocal para contato sobre turnos e diárias, conforme a{" "}
              <Link
                href="/privacidade"
                target="_blank"
                className="font-semibold text-[#0F172A] underline hover:text-[#10B981]"
              >
                Política de Privacidade (LGPD)
              </Link>
              .
            </span>
          </label>

          {/* Erro */}
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-sm text-red-700"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Botão de envio */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 disabled:bg-emerald-400 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Salvando cadastro...</span>
              </>
            ) : (
              <span>Entrar na fila de alertas</span>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
