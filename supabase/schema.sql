-- ============================================
-- GENESIS BIOMECHANICS - DATABASE SCHEMA
-- Run this in Supabase SQL Editor to set up tables
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ENUM TYPES
-- ============================================

CREATE TYPE plan_tier AS ENUM ('free', 'genesis_basic', 'genesis_pro');
CREATE TYPE action_type AS ENUM ('analysis', 'chat', 'export');
CREATE TYPE input_mode AS ENUM ('video', 'photo', 'text');

-- ============================================
-- USERS TABLE
-- Extended profile data (auth.users handles authentication)
-- ============================================

CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  genesis_user_id UUID, -- Link to GENESIS platform
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- Auto-create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- QUOTAS TABLE
-- ============================================

CREATE TABLE public.quotas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  plan plan_tier DEFAULT 'free',
  analyses_remaining INT DEFAULT 5,
  analyses_limit INT DEFAULT 5,
  chat_messages_remaining INT DEFAULT 3,
  chat_messages_limit INT DEFAULT 3,
  reset_at TIMESTAMPTZ,
  features JSONB DEFAULT '{"ghostPlayer": false, "advancedMetrics": false, "exportPdf": false, "extendedHistory": false, "unlimitedChat": false}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.quotas ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own quota"
  ON public.quotas FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own quota"
  ON public.quotas FOR UPDATE
  USING (auth.uid() = user_id);

-- Auto-create quota on user creation
CREATE OR REPLACE FUNCTION public.handle_new_user_quota()
RETURNS TRIGGER AS $$
DECLARE
  next_reset TIMESTAMPTZ;
BEGIN
  -- Calculate next month's first day
  next_reset := date_trunc('month', NOW()) + INTERVAL '1 month';

  INSERT INTO public.quotas (user_id, reset_at)
  VALUES (NEW.id, next_reset);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_user_created_quota
  AFTER INSERT ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_quota();

-- ============================================
-- USAGE LOGS TABLE
-- ============================================

CREATE TABLE public.usage_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action action_type NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own usage logs"
  ON public.usage_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own usage logs"
  ON public.usage_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Index for querying user's recent usage
CREATE INDEX idx_usage_logs_user_created ON public.usage_logs(user_id, created_at DESC);

-- ============================================
-- ANALYSIS HISTORY TABLE
-- ============================================

CREATE TABLE public.analysis_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  result JSONB NOT NULL,
  input_mode input_mode NOT NULL,
  exercise TEXT,
  score INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.analysis_history ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own analysis history"
  ON public.analysis_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own analysis"
  ON public.analysis_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Index for querying user's recent analyses
CREATE INDEX idx_analysis_history_user_created ON public.analysis_history(user_id, created_at DESC);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Decrement analysis count (atomic operation)
CREATE OR REPLACE FUNCTION public.decrement_analysis(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  remaining INT;
  unlimited BOOLEAN;
BEGIN
  -- Get current quota
  SELECT
    analyses_remaining,
    analyses_limit = -1
  INTO remaining, unlimited
  FROM public.quotas
  WHERE user_id = p_user_id;

  -- If unlimited, always return true
  IF unlimited THEN
    RETURN TRUE;
  END IF;

  -- Check if quota available
  IF remaining <= 0 THEN
    RETURN FALSE;
  END IF;

  -- Decrement
  UPDATE public.quotas
  SET
    analyses_remaining = analyses_remaining - 1,
    updated_at = NOW()
  WHERE user_id = p_user_id;

  -- Log usage
  INSERT INTO public.usage_logs (user_id, action, metadata)
  VALUES (p_user_id, 'analysis', '{"source": "biomechanics"}'::jsonb);

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Reset monthly quotas (run via cron)
CREATE OR REPLACE FUNCTION public.reset_monthly_quotas()
RETURNS VOID AS $$
DECLARE
  next_reset TIMESTAMPTZ;
BEGIN
  next_reset := date_trunc('month', NOW()) + INTERVAL '1 month';

  UPDATE public.quotas
  SET
    analyses_remaining = CASE
      WHEN plan = 'free' THEN 5
      WHEN plan = 'genesis_basic' THEN 50
      WHEN plan = 'genesis_pro' THEN -1
    END,
    chat_messages_remaining = CASE
      WHEN plan = 'free' THEN 3
      WHEN plan = 'genesis_basic' THEN 20
      WHEN plan = 'genesis_pro' THEN -1
    END,
    reset_at = next_reset,
    updated_at = NOW()
  WHERE reset_at <= NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- UPDATED_AT TRIGGER
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_quotas_updated_at
  BEFORE UPDATE ON public.quotas
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
