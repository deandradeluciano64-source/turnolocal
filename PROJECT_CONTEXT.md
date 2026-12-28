# PROJECT_CONTEXT.md

> **Regra de ouro:** Sempre leia este arquivo antes de criar novas telas, componentes ou tabelas para manter o padrão visual, arquitetural e de banco de dados.

## 1. Visão Geral do Produto

Web App (**Mobile-First**) de turnos sob demanda para **supermercados, panificadoras e varejo local** — no estilo **"Uber de turnos"**, sem vínculo empregatício fixo.

- **Modelos de contratação suportados:** Diárias, MEI e Contrato Intermitente.
- **Público-alvo:**
  - **Estabelecimentos (Contratantes):** publicam turnos, gerenciam vagas urgentes e avaliam profissionais.
  - **Trabalhadores (Profissionais):** visualizam turnos próximos, aceitam diárias, registram check-in/check-out e acompanham ganhos.
- **Idioma da interface:** 100% **Português do Brasil (PT-BR)** (textos, labels, mensagens de erro, notificações, datas e moeda `R$`).

---

## 2. Stack Tecnológica

- **Framework:** Next.js (**App Router**)
- **Linguagem:** TypeScript (strict mode)
- **Estilização:** Tailwind CSS
- **Ícones:** Lucide Icons (`lucide-react`)
- **Backend & Banco de Dados:** Supabase (**PostgreSQL**, Auth, RLS)

---

## 3. Design System e Padrões Visuais

- **Abordagem:** **Mobile-First** — toda tela deve ser projetada primeiro para uso em celulares e adaptada progressivamente para desktop.
- **Estilo:** Limpo, direto e focado em ação rápida, com **botões grandes** (área de toque generosa, mínimo recomendado `h-12` / `48px`) e hierarquia clara.
- **Paleta de Cores (Alta Confiança):**
  - **Primária (Azul Escuro):** `#0F172A` — textos principais, cabeçalhos, navegação e elementos de autoridade.
  - **Destaque / Ações e Dinheiro (Verde Esmeralda):** `#10B981` — CTAs principais, confirmações, valores de diária e status positivos.
  - **Fundo Claro:** `#F8FAFC` — background principal das telas.
  - **Superfícies:** Branco (`#FFFFFF`) para cards e modais com bordas sutis para manter contraste e leveza.
- **Formatação Local (PT-BR):**
  - Valores monetários em `R$ 0,00` (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`).
  - Datas e horários no padrão brasileiro (`dd/mm/aaaa`, `HH:mm`).

---

## 4. Regras de Arquitetura

- **Next.js App Router:**
  - Priorize **Server Components** por padrão; use `"use client"` apenas em componentes que precisem de interatividade, estado local ou APIs do navegador.
  - Organize rotas, layouts e componentes reutilizáveis de forma modular e tipada.
- **TypeScript:**
  - Evite `any`. Tipar props, respostas do Supabase e entidades de domínio explicitamente.
- **Supabase (PostgreSQL):**
  - Utilize nomes claros e consistentes em tabelas e colunas (ex.: `snake_case` no banco).
  - Sempre considere **Row Level Security (RLS)** para proteger dados entre estabelecimentos e trabalhadores.
  - Valide entradas críticas no servidor antes de persistir no banco.
- **UX de Campo:**
  - Feedback visual claro para estados de carregamento (`loading`), vazio (`empty state`), sucesso e erro.
  - Fluxos curtos e objetivos para quem está operando no celular durante o turno.

---

## 5. Checklist Antes de Criar Novas Telas

1. Ler este `PROJECT_CONTEXT.md`.
2. Garantir layout **Mobile-First** com botões grandes e toque confortável.
3. Aplicar a paleta oficial (`#0F172A`, `#10B981`, `#F8FAFC`).
4. Manter toda a copy em **PT-BR**.
5. Seguir as tipagens e convenções do **Supabase / PostgreSQL**.
