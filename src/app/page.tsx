import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  MessageCircle,
  ShieldCheck,
  Store,
  UserPlus,
  Zap,
} from "lucide-react";

const steps = [
  {
    number: "1",
    title: "Cadastre-se grátis",
    description:
      "Informe suas funções, dias livres e bairro em menos de 2 minutos pelo celular.",
    icon: UserPlus,
  },
  {
    number: "2",
    title: "Receba alertas no WhatsApp",
    description:
      "Quando um mercado ou panificadora precisar de reforço perto de você, avisamos na hora.",
    icon: MessageCircle,
  },
  {
    number: "3",
    title: "Trabalhe e receba sua diária",
    description:
      "Aceite o turno que cabe na sua agenda, faça o trabalho e receba o pagamento combinado.",
    icon: Banknote,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Cabeçalho */}
      <header className="w-full bg-white border-b border-slate-200/80">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="w-9 h-9 rounded-xl bg-[#0F172A] text-[#10B981] flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </span>
            <span>TurnoLocal</span>
          </Link>
          <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
            Varejo sob demanda
          </span>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-8 flex flex-col gap-10">
        {/* Hero */}
        <section className="flex flex-col gap-5 text-center sm:text-left">
          <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full w-fit mx-auto sm:mx-0">
            <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            Diárias, MEI e Contrato Intermitente
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-[#0F172A]">
            Turnos extras no comércio local,{" "}
            <span className="text-[#10B981]">direto no seu celular.</span>
          </h1>

          <p className="text-base text-slate-600 leading-relaxed">
            Conectamos supermercados, panificadoras e lojas da sua cidade com
            quem quer fazer renda extra sem burocracia e sem vínculo fixo.
          </p>

          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 text-center sm:text-left">
            📍 Operação inicial exclusiva para moradores e estabelecimentos de
            Guarapuava - PR.
          </div>

          {/* Dois caminhos claros */}
          <div className="flex flex-col gap-3 pt-2">
            <Link
              href="/cadastro-trabalhador"
              className="w-full h-14 px-5 rounded-2xl bg-[#10B981] hover:bg-emerald-600 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <span>Quero fazer turnos extras</span>
              <ArrowRight className="w-5 h-5" />
            </Link>

            <Link
              href="/mercado/login"
              className="w-full h-14 px-5 rounded-2xl bg-white hover:bg-slate-50 active:scale-[0.99] text-[#0F172A] border-2 border-[#0F172A] font-bold text-base flex items-center justify-center gap-2 transition-all"
            >
              <Store className="w-5 h-5" />
              <span>Sou Mercado / Empresa</span>
            </Link>
          </div>
        </section>

        {/* Como funciona - 3 passos */}
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-bold text-[#0F172A]">
            Como funciona em 3 passos
          </h2>

          <div className="flex flex-col gap-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-start gap-4 shadow-xs"
                >
                  <div className="w-12 h-12 shrink-0 rounded-xl bg-emerald-50 text-[#10B981] flex items-center justify-center">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#10B981]">
                        Passo {step.number}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-[#0F172A]">
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Rodapé simples */}
      <footer className="w-full border-t border-slate-200/80 bg-white py-5 px-4">
        <div className="max-w-lg mx-auto text-center text-xs text-slate-500 flex flex-col gap-1.5">
          <p>
            TurnoLocal — Turnos sob demanda para supermercados, panificadoras e
            varejo local.
          </p>
          <Link
            href="/privacidade"
            className="font-semibold text-[#0F172A] hover:text-[#10B981] underline transition-colors"
          >
            Política de Privacidade e Termos de Uso (LGPD)
          </Link>
        </div>
      </footer>
    </div>
  );
}
