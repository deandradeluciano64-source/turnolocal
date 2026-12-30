-- =============================================================================
-- Schema PostgreSQL / Supabase
-- Web App Mobile-First de Turnos Sob Demanda para Varejo Local
-- =============================================================================

-- Extensões úteis
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- ENUMs
-- =============================================================================

CREATE TYPE user_role AS ENUM (
  'worker',
  'store',
  'store_manager',
  'admin'
);

CREATE TYPE legal_status AS ENUM (
  'diarista',
  'mei',
  'intermitente'
);

CREATE TYPE shift_status AS ENUM (
  'open',
  'filled',
  'in_progress',
  'completed',
  'cancelled'
);

CREATE TYPE application_status AS ENUM (
  'pending',
  'notified',
  'accepted',
  'checked_in',
  'rejected',
  'cancelled',
  'no_show',
  'completed'
);

-- =============================================================================
-- Função auxiliar para atualizar updated_at automaticamente
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- 1. profiles (MVP: sem FK obrigatória para auth.users, permite cadastro rápido)
-- =============================================================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role user_role NOT NULL DEFAULT 'worker',
  full_name TEXT NOT NULL,
  phone TEXT,
  password_hash TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- =============================================================================
-- 2. stores (estabelecimentos: supermercados, panificadoras, varejo local)
-- =============================================================================

CREATE TABLE public.stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  cnpj TEXT UNIQUE,
  category TEXT NOT NULL,
  address TEXT NOT NULL,
  neighborhood TEXT,
  city TEXT NOT NULL,
  state CHAR(2) NOT NULL,
  zip_code TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  rating_avg NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (rating_avg >= 0 AND rating_avg <= 5),
  rating_count INTEGER NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  subscription_status TEXT NOT NULL DEFAULT 'trial' CHECK (subscription_status IN ('trial', 'active', 'past_due')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_stores_updated_at
  BEFORE UPDATE ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- =============================================================================
-- 3. worker_profiles (perfil profissional do trabalhador)
-- =============================================================================

CREATE TABLE public.worker_profiles (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  cpf TEXT UNIQUE,
  cnpj_mei TEXT,
  legal_status legal_status NOT NULL DEFAULT 'diarista',
  skills TEXT[] NOT NULL DEFAULT '{}',
  bio TEXT,
  pix_key TEXT,
  city TEXT,
  state CHAR(2),
  rating_avg NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (rating_avg >= 0 AND rating_avg <= 5),
  rating_count INTEGER NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  completed_shifts_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_shifts_count >= 0),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_worker_profiles_updated_at
  BEFORE UPDATE ON public.worker_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- =============================================================================
-- 4. shifts (turnos / vagas sob demanda)
-- =============================================================================

CREATE TABLE public.shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  role_needed TEXT NOT NULL,
  description TEXT,
  legal_status legal_status NOT NULL DEFAULT 'diarista',
  status shift_status NOT NULL DEFAULT 'open',
  shift_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  pay_amount NUMERIC(10, 2) NOT NULL CHECK (pay_amount > 0),
  spots_total INTEGER NOT NULL DEFAULT 1 CHECK (spots_total > 0),
  spots_filled INTEGER NOT NULL DEFAULT 0 CHECK (spots_filled >= 0 AND spots_filled <= spots_total),
  address_snapshot TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_shifts_updated_at
  BEFORE UPDATE ON public.shifts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- =============================================================================
-- 5. shift_applications (candidaturas aos turnos)
-- =============================================================================

CREATE TABLE public.shift_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id UUID NOT NULL REFERENCES public.shifts(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  status application_status NOT NULL DEFAULT 'pending',
  note TEXT,
  check_in_at TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  payment_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_shift_worker UNIQUE (shift_id, worker_id)
);

CREATE TRIGGER set_shift_applications_updated_at
  BEFORE UPDATE ON public.shift_applications
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- =============================================================================
-- 6. reviews (avaliações pós-turno entre estabelecimento e trabalhador)
-- =============================================================================

CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id UUID NOT NULL REFERENCES public.shifts(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_review_per_shift_pair UNIQUE (shift_id, reviewer_id, reviewee_id),
  CONSTRAINT no_self_review CHECK (reviewer_id <> reviewee_id)
);

-- =============================================================================
-- Índices para performance
-- =============================================================================

-- profiles
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- stores
CREATE INDEX idx_stores_owner_id ON public.stores(owner_id);
CREATE INDEX idx_stores_city_state ON public.stores(city, state);

-- worker_profiles
CREATE INDEX idx_worker_profiles_legal_status ON public.worker_profiles(legal_status);
CREATE INDEX idx_worker_profiles_city_state ON public.worker_profiles(city, state);

-- shifts
CREATE INDEX idx_shifts_store_id ON public.shifts(store_id);
CREATE INDEX idx_shifts_status ON public.shifts(status);
CREATE INDEX idx_shifts_shift_date ON public.shifts(shift_date);
CREATE INDEX idx_shifts_open_by_date ON public.shifts(shift_date, start_time) WHERE status = 'open';

-- shift_applications
CREATE INDEX idx_shift_applications_shift_id ON public.shift_applications(shift_id);
CREATE INDEX idx_shift_applications_worker_id ON public.shift_applications(worker_id);
CREATE INDEX idx_shift_applications_status ON public.shift_applications(status);

-- reviews
CREATE INDEX idx_reviews_shift_id ON public.reviews(shift_id);
CREATE INDEX idx_reviews_reviewer_id ON public.reviews(reviewer_id);
CREATE INDEX idx_reviews_reviewee_id ON public.reviews(reviewee_id);

-- =============================================================================
-- RLS (MVP): desabilitado temporariamente para facilitar inserções e leituras
-- IMPORTANTE: reabilite o RLS e configure políticas antes de ir para produção.
-- =============================================================================

ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.shifts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews DISABLE ROW LEVEL SECURITY;
