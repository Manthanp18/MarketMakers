-- COMPLETE CLEAN INSTALLATION
-- This script removes ALL old tables and installs fresh username-based auth schema
-- Run this ENTIRE file as ONE query in Supabase SQL Editor

-- =====================================================
-- STEP 1: DROP ALL TRIGGERS
-- =====================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users CASCADE;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles CASCADE;
DROP TRIGGER IF EXISTS update_mt5_accounts_updated_at ON public.mt5_accounts CASCADE;
DROP TRIGGER IF EXISTS update_eas_updated_at ON public.eas CASCADE;
DROP TRIGGER IF EXISTS update_ea_settings_updated_at ON public.ea_settings CASCADE;
DROP TRIGGER IF EXISTS update_daily_account_stats_updated_at ON public.daily_account_stats CASCADE;
DROP TRIGGER IF EXISTS set_updated_at ON public.profiles CASCADE;
DROP TRIGGER IF EXISTS set_updated_at ON public.mt5_accounts CASCADE;
DROP TRIGGER IF EXISTS set_updated_at ON public.daily_account_stats CASCADE;
DROP TRIGGER IF EXISTS set_updated_at ON public.eas CASCADE;
DROP TRIGGER IF EXISTS set_updated_at ON public.ea_settings CASCADE;

-- =====================================================
-- STEP 2: DROP ALL FUNCTIONS
-- =====================================================
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.update_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.handle_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.update_account_status() CASCADE;
DROP FUNCTION IF EXISTS public.aggregate_yesterday() CASCADE;
DROP FUNCTION IF EXISTS public.aggregate_daily_stats(date) CASCADE;
DROP FUNCTION IF EXISTS public.aggregate_date_range(date, date) CASCADE;
DROP FUNCTION IF EXISTS public.cleanup_old_snapshots() CASCADE;
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;

-- =====================================================
-- STEP 3: DROP ALL TABLES (from both old and new schemas)
-- =====================================================
DROP TABLE IF EXISTS public.daily_stats CASCADE;
DROP TABLE IF EXISTS public.daily_account_stats CASCADE;
DROP TABLE IF EXISTS public.deals CASCADE;
DROP TABLE IF EXISTS public.account_snapshots CASCADE;
DROP TABLE IF EXISTS public.mt5_accounts CASCADE;
DROP TABLE IF EXISTS public.api_keys CASCADE;
DROP TABLE IF EXISTS public.ea_settings CASCADE;
DROP TABLE IF EXISTS public.eas CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- =====================================================
-- STEP 4: ENABLE EXTENSIONS
-- =====================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- =====================================================
-- STEP 5: CREATE TABLES
-- =====================================================

-- Profiles table (username-based auth)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  email text UNIQUE NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'client')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX idx_profiles_username ON public.profiles(username) WHERE is_active = true;
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- API keys table
CREATE TABLE public.api_keys (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  key_hash text UNIQUE NOT NULL,
  name text NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);

CREATE INDEX idx_api_keys_hash ON public.api_keys(key_hash) WHERE is_active = true;
CREATE INDEX idx_api_keys_user ON public.api_keys(user_id);

-- EAs table
CREATE TABLE public.eas (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  long_description text,
  price decimal(10,2) NOT NULL,
  image_url text,
  backtest_url text,
  manual_total_profit decimal(15,2),
  manual_win_rate decimal(5,2),
  manual_total_trades int,
  manual_avg_profit decimal(15,2),
  manual_max_drawdown decimal(15,2),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_eas_published ON public.eas(is_published, created_at DESC);
CREATE INDEX idx_eas_slug ON public.eas(slug);

-- MT5 accounts table
CREATE TABLE public.mt5_accounts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_number bigint NOT NULL,
  account_name text,
  broker text,
  server text,
  currency text NOT NULL DEFAULT 'USD',
  leverage int,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('connected', 'disconnected', 'pending', 'error')),
  last_seen_at timestamptz,
  balance decimal(15,2),
  equity decimal(15,2),
  margin decimal(15,2),
  free_margin decimal(15,2),
  margin_level decimal(10,2),
  profit decimal(15,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, account_number)
);

CREATE INDEX idx_mt5_accounts_user ON public.mt5_accounts(user_id);
CREATE INDEX idx_mt5_accounts_number ON public.mt5_accounts(account_number);
CREATE INDEX idx_mt5_accounts_status ON public.mt5_accounts(status, last_seen_at DESC);

-- Account snapshots table
CREATE TABLE public.account_snapshots (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id uuid NOT NULL REFERENCES public.mt5_accounts(id) ON DELETE CASCADE,
  snapshot_time timestamptz NOT NULL DEFAULT now(),
  balance decimal(15,2) NOT NULL,
  equity decimal(15,2) NOT NULL,
  margin decimal(15,2),
  free_margin decimal(15,2),
  margin_level decimal(10,2),
  profit decimal(15,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_snapshots_account_time ON public.account_snapshots(account_id, snapshot_time DESC);
CREATE INDEX idx_snapshots_time ON public.account_snapshots(snapshot_time DESC);

-- Deals table
CREATE TABLE public.deals (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id uuid NOT NULL REFERENCES public.mt5_accounts(id) ON DELETE CASCADE,
  ticket bigint NOT NULL,
  order_ticket bigint,
  symbol text NOT NULL,
  deal_type text NOT NULL,
  entry_type text,
  volume decimal(15,2) NOT NULL,
  price decimal(15,8) NOT NULL,
  profit decimal(15,2) NOT NULL,
  swap decimal(15,2),
  commission decimal(15,2),
  fee decimal(15,2),
  time_msc bigint NOT NULL,
  deal_time timestamptz NOT NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(account_id, ticket)
);

CREATE INDEX idx_deals_account ON public.deals(account_id, deal_time DESC);
CREATE INDEX idx_deals_ticket ON public.deals(ticket);
CREATE INDEX idx_deals_symbol ON public.deals(symbol, deal_time DESC);
CREATE INDEX idx_deals_time ON public.deals(deal_time DESC);

-- Daily stats table
CREATE TABLE public.daily_stats (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id uuid NOT NULL REFERENCES public.mt5_accounts(id) ON DELETE CASCADE,
  stat_date date NOT NULL,
  starting_balance decimal(15,2) NOT NULL,
  ending_balance decimal(15,2) NOT NULL,
  starting_equity decimal(15,2) NOT NULL,
  ending_equity decimal(15,2) NOT NULL,
  total_profit decimal(15,2) NOT NULL DEFAULT 0,
  total_loss decimal(15,2) NOT NULL DEFAULT 0,
  net_profit decimal(15,2) NOT NULL DEFAULT 0,
  trades_count int NOT NULL DEFAULT 0,
  winning_trades int NOT NULL DEFAULT 0,
  losing_trades int NOT NULL DEFAULT 0,
  max_equity decimal(15,2),
  min_equity decimal(15,2),
  max_drawdown decimal(15,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(account_id, stat_date)
);

CREATE INDEX idx_daily_stats_account_date ON public.daily_stats(account_id, stat_date DESC);
CREATE INDEX idx_daily_stats_date ON public.daily_stats(stat_date DESC);

-- =====================================================
-- STEP 6: ENABLE ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mt5_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_stats ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 7: CREATE RLS POLICIES
-- =====================================================

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can insert profiles" ON public.profiles FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update profiles" ON public.profiles FOR UPDATE USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- API keys policies
CREATE POLICY "Users can view their own API keys" ON public.api_keys FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all API keys" ON public.api_keys FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- EAs policies
CREATE POLICY "Anyone can view published EAs" ON public.eas FOR SELECT USING (is_published = true);
CREATE POLICY "Admins can manage all EAs" ON public.eas FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- MT5 accounts policies
CREATE POLICY "Users can view their own accounts" ON public.mt5_accounts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all accounts" ON public.mt5_accounts FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Snapshots policies
CREATE POLICY "Users can view their own snapshots" ON public.account_snapshots FOR SELECT USING (EXISTS (SELECT 1 FROM public.mt5_accounts WHERE id = account_snapshots.account_id AND user_id = auth.uid()));
CREATE POLICY "Admins can manage all snapshots" ON public.account_snapshots FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Deals policies
CREATE POLICY "Users can view their own deals" ON public.deals FOR SELECT USING (EXISTS (SELECT 1 FROM public.mt5_accounts WHERE id = deals.account_id AND user_id = auth.uid()));
CREATE POLICY "Admins can manage all deals" ON public.deals FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Daily stats policies
CREATE POLICY "Users can view their own stats" ON public.daily_stats FOR SELECT USING (EXISTS (SELECT 1 FROM public.mt5_accounts WHERE id = daily_stats.account_id AND user_id = auth.uid()));
CREATE POLICY "Admins can manage all stats" ON public.daily_stats FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- =====================================================
-- STEP 8: CREATE FUNCTIONS
-- =====================================================

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'client')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- STEP 9: CREATE TRIGGERS
-- =====================================================

-- Trigger for new auth users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_mt5_accounts_updated_at BEFORE UPDATE ON public.mt5_accounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_eas_updated_at BEFORE UPDATE ON public.eas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
