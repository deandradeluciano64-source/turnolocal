-- =============================================================================
-- Blindagem LGPD: Ativa Row Level Security (RLS) e bloqueia acesso direto
-- Execute este script no SQL Editor do Supabase DEPOIS de configurar
-- SUPABASE_SERVICE_ROLE_KEY na Vercel e no .env.local.
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Revoga qualquer leitura/escrita direta pelas roles públicas (navegador)
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.stores FROM anon, authenticated;
REVOKE ALL ON TABLE public.worker_profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.shifts FROM anon, authenticated;
REVOKE ALL ON TABLE public.shift_applications FROM anon, authenticated;
REVOKE ALL ON TABLE public.reviews FROM anon, authenticated;

-- Garante permissão explícita para a role service_role (usada nas API Routes)
GRANT ALL ON TABLE public.profiles TO service_role;
GRANT ALL ON TABLE public.stores TO service_role;
GRANT ALL ON TABLE public.worker_profiles TO service_role;
GRANT ALL ON TABLE public.shifts TO service_role;
GRANT ALL ON TABLE public.shift_applications TO service_role;
GRANT ALL ON TABLE public.reviews TO service_role;

-- Remove políticas permissivas antigas, caso existam
DROP POLICY IF EXISTS "allow_all_profiles" ON public.profiles;
DROP POLICY IF EXISTS "allow_all_stores" ON public.stores;
DROP POLICY IF EXISTS "allow_all_worker_profiles" ON public.worker_profiles;
DROP POLICY IF EXISTS "allow_all_shifts" ON public.shifts;
DROP POLICY IF EXISTS "allow_all_shift_applications" ON public.shift_applications;
DROP POLICY IF EXISTS "allow_all_reviews" ON public.reviews;

-- A role service_role (usada apenas nas API Routes do servidor Next.js)
-- continua com acesso total automaticamente e ignora RLS.
