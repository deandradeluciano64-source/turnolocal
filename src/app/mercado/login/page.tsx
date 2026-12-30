"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  LogIn,
  MapPin,
  Store,
  UserPlus,
} from "lucide-react";

type ActiveTab = "login" | "register";

function formatWhatsApp(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export default function MercadoLoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ActiveTab>("login");

  // Login state
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register state
  const [managerName, setManagerName] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [address, setAddress] = useState("");
  const [lgpdConsent, setLgpdConsent] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const saveSessionAndRedirect = (data: {
    storeId: string;
    managerId: string;
    storeName: string;
    storeNeighborhood: string;
  }) => {
    localStorage.setItem("store_id", data.storeId);
    localStorage.setItem("manager_id", data.managerId);
    localStorage.setItem("store_name", data.storeName);
    localStorage.setItem("store_neighborhood", data.storeNeighborhood);
    router.push("/mercado/painel");
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const digits = loginPhone.replace(/\D/g, "");
    if (digits.length < 10) {
      setErrorMessage("Informe um WhatsApp válido com DDD.");
      return;
    }

    if (!loginPassword) {
      setErrorMessage("Informe sua senha.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/stores/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: loginPhone.trim(),
          password: loginPassword,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.error ?? "Erro ao entrar no sistema.");
        return;
      }

      saveSessionAndRedirect({
        storeId: result.storeId,
        managerId: result.managerId,
        storeName: result.storeName,
        storeNeighborhood: result.storeNeighborhood ?? "",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao entrar no sistema.";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!managerName.trim()) {
      setErrorMessage("Informe o nome do responsável/gerente.");
      return;
    }

    const digits = registerPhone.replace(/\D/g, "");
    if (digits.length < 10) {
      setErrorMessage("Informe um WhatsApp válido com DDD.");
      return;
    }

    if (registerPassword.length < 6) {
      setErrorMessage("Crie uma senha com pelo menos 6 caracteres.");
      return;
    }

    if (!businessName.trim() || !neighborhood.trim() || !address.trim()) {
      setErrorMessage("Preencha Nome Fantasia, Bairro e Endereço da loja.");
      return;
    }

    if (!lgpdConsent) {
      setErrorMessage(
        "Você precisa concordar com o aviso de privacidade (LGPD) para concluir o cadastro."
      );
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/stores/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          managerName: managerName.trim(),
          phone: registerPhone.trim(),
          password: registerPassword,
          businessName: businessName.trim(),
          cnpj: cnpj.trim() || null,
          neighborhood: neighborhood.trim(),
          address: address.trim(),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Erro ao cadastrar mercado.");
      }

      saveSessionAndRedirect({
        storeId: result.storeId,
        managerId: result.managerId,
        storeName: result.storeName,
        storeNeighborhood: result.storeNeighborhood ?? "",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao cadastrar mercado.";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="w-full bg-white border-b border-slate-200/80">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:text-[#10B981] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Início
          </Link>
          <span className="text-sm font-bold text-[#0F172A]">
            Área do Mercado
          </span>
          <div className="w-12" />
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-8 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-[#0F172A] text-[#10B981] flex items-center justify-center">
            <Store className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            Portal do Estabelecimento
          </h1>
          <p className="text-sm text-slate-600">
            Abra turnos extras e encontre trabalhadores disponíveis rapidamente.
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5 text-sm text-emerald-900">
          <MapPin className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
          <p className="leading-snug">
            <strong>Atenção:</strong> No momento, o TurnoLocal atende
            exclusivamente moradores e estabelecimentos de{" "}
            <strong>Guarapuava - PR</strong>.
          </p>
        </div>

        {/* Abas */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setActiveTab("login");
              setErrorMessage(null);
            }}
            className={`h-12 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "login"
                ? "bg-white text-[#0F172A] shadow-xs"
                : "text-slate-600 hover:text-[#0F172A]"
            }`}
          >
            <LogIn className="w-4 h-4" />
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("register");
              setErrorMessage(null);
            }}
            className={`h-12 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-white text-[#0F172A] shadow-xs"
                : "text-slate-600 hover:text-[#0F172A]"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Cadastrar Mercado
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-sm text-red-700"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {activeTab === "login" ? (
          <form
            onSubmit={handleLogin}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-4 shadow-xs"
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="loginPhone"
                className="text-sm font-semibold text-[#0F172A]"
              >
                WhatsApp cadastrado do gerente
              </label>
              <input
                id="loginPhone"
                type="tel"
                inputMode="numeric"
                placeholder="(42) 99999-9999"
                value={loginPhone}
                onChange={(e) => setLoginPhone(formatWhatsApp(e.target.value))}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="loginPassword"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Senha
              </label>
              <input
                id="loginPassword"
                type="password"
                placeholder="Digite sua senha"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 disabled:bg-emerald-400 text-white font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Entrando...</span>
                </>
              ) : (
                <span>Entrar no painel</span>
              )}
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleRegister}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-4 shadow-xs"
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="managerName"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Nome do gerente / responsável
              </label>
              <input
                id="managerName"
                type="text"
                placeholder="Ex.: João Pereira"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="registerPhone"
                className="text-sm font-semibold text-[#0F172A]"
              >
                WhatsApp do gerente
              </label>
              <input
                id="registerPhone"
                type="tel"
                inputMode="numeric"
                placeholder="(42) 99999-9999"
                value={registerPhone}
                onChange={(e) =>
                  setRegisterPhone(formatWhatsApp(e.target.value))
                }
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="registerPassword"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Crie uma senha (mín. 6 caracteres)
              </label>
              <input
                id="registerPassword"
                type="password"
                placeholder="Ex.: Senha forte com letras e números"
                value={registerPassword}
                onChange={(e) => setRegisterPassword(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="h-px bg-slate-200 my-1" />

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="businessName"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Nome Fantasia do Mercado / Loja
              </label>
              <input
                id="businessName"
                type="text"
                placeholder="Ex.: Supermercado Bom Preço"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="cnpj"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  CNPJ
                </label>
                <span className="text-xs text-slate-500">Opcional</span>
              </div>
              <input
                id="cnpj"
                type="text"
                placeholder="00.000.000/0001-00"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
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
                placeholder="Ex.: Santa Cruz"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="address"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Endereço completo
              </label>
              <input
                id="address"
                type="text"
                placeholder="Rua, número e ponto de referência"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
              />
            </div>

            <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lgpdConsent}
                onChange={(e) => setLgpdConsent(e.target.checked)}
                required
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#10B981] focus:ring-[#10B981] shrink-0"
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                Concordo com o uso e compartilhamento do meu WhatsApp
                exclusivamente entre estabelecimentos e trabalhadores
                cadastrados no TurnoLocal para contato sobre turnos e diárias,
                conforme a{" "}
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

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-14 rounded-2xl bg-[#10B981] hover:bg-emerald-600 disabled:bg-emerald-400 text-white font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed mt-1"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Cadastrando...</span>
                </>
              ) : (
                <span>Cadastrar meu Mercado</span>
              )}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
