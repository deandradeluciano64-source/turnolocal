import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Política de Privacidade e Termos de Uso — TurnoLocal",
  description:
    "Saiba como o TurnoLocal coleta, usa e protege seus dados conforme a LGPD.",
};

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="w-full bg-white border-b border-slate-200/80 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:text-[#10B981] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Início
          </Link>
          <span className="text-sm font-bold text-[#0F172A]">
            Privacidade e Termos
          </span>
          <div className="w-12" />
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#10B981] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A] leading-tight">
              Política de Privacidade e Termos de Uso
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei
              nº 13.709/2018)
            </p>
          </div>
        </div>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-3 shadow-xs text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#0F172A]">
            1. Quais dados coletamos
          </h2>
          <p>
            Coletamos apenas as informações necessárias para conectar
            trabalhadores disponíveis a estabelecimentos locais (supermercados,
            panificadoras e varejo):
          </p>
          <ul className="list-disc pl-5 flex flex-col gap-1">
            <li>
              <strong>Trabalhadores:</strong> nome completo, WhatsApp, cidade,
              bairro, meio de transporte, funções de interesse, dias
              disponíveis, situação legal (diarista, MEI ou contrato
              intermitente) e chave Pix (opcional).
            </li>
            <li>
              <strong>Estabelecimentos e gerentes:</strong> nome do responsável,
              WhatsApp, nome fantasia da loja, CNPJ (opcional), bairro e
              endereço.
            </li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-3 shadow-xs text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#0F172A]">
            2. Como usamos e compartilhamos seus dados
          </h2>
          <p>
            O seu WhatsApp e informações de perfil são usados{" "}
            <strong>exclusivamente</strong> para viabilizar o contato sobre
            turnos extras, diárias, confirmações e avaliações dentro do
            TurnoLocal.
          </p>
          <p>
            Nós <strong>não vendemos</strong>, não alugamos e não
            compartilhamos seus dados com terceiros para fins de publicidade.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-3 shadow-xs text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#0F172A]">
            3. Segurança e armazenamento
          </h2>
          <p>
            Os dados são armazenados em infraestrutura com criptografia em
            trânsito (HTTPS) e controle de acesso restrito no servidor (Row
            Level Security ativo no banco de dados), impedindo leituras públicas
            diretas pelo navegador.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-3 shadow-xs text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#0F172A]">
            4. Seus direitos (LGPD)
          </h2>
          <p>
            A qualquer momento, você pode solicitar a{" "}
            <strong>confirmação, correção ou exclusão total</strong> dos seus
            dados cadastrados no TurnoLocal, entrando em contato diretamente com
            o suporte da plataforma.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-3 shadow-xs text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#0F172A]">
            5. Termos de Uso (Resumo)
          </h2>
          <ul className="list-disc pl-5 flex flex-col gap-1">
            <li>
              O TurnoLocal atua apenas como intermediador digital para conectar
              estabelecimentos e trabalhadores sob demanda (diárias, MEI ou
              contrato intermitente).
            </li>
            <li>
              Valores, horários, condições do local e pagamento da diária são
              combinados e cumpridos diretamente entre o estabelecimento e o
              profissional.
            </li>
            <li>
              Cada usuário é responsável pela veracidade das informações
              cadastradas e pelo uso respeitoso do canal de WhatsApp.
            </li>
          </ul>
        </section>

        <Link
          href="/"
          className="w-full h-12 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center transition-colors"
        >
          Voltar para a página inicial
        </Link>
      </main>
    </div>
  );
}
