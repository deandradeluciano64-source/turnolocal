-- Adiciona coluna password_hash para login seguro (WhatsApp + Senha) dos gerentes
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS password_hash TEXT;
