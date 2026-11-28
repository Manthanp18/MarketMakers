-- Market Makers Platform Database Schema
-- Username-based authentication (no email signup)
-- Admin creates all users manually

-- FIRST: Drop existing triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS update_mt5_accounts_updated_at ON public.mt5_accounts;
DROP TRIGGER IF EXISTS update_eas_updated_at ON public.eas;

-- Drop existing functions
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.update_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.update_account_status() CASCADE;
DROP FUNCTION IF EXISTS public.aggregate_yesterday() CASCADE;
DROP FUNCTION IF EXISTS public.aggregate_daily_stats(date) CASCADE;
DROP FUNCTION IF EXISTS public.aggregate_date_range(date, date) CASCADE;
DROP FUNCTION IF EXISTS public.cleanup_old_snapshots() CASCADE;

-- Drop all tables (CASCADE will drop indexes, constraints, and RLS policies)
DROP TABLE IF EXISTS public.daily_stats CASCADE;
DROP TABLE IF EXISTS public.deals CASCADE;
DROP TABLE IF EXISTS public.account_snapshots CASCADE;
DROP TABLE IF EXISTS public.mt5_accounts CASCADE;
DROP TABLE IF EXISTS public.api_keys CASCADE;
DROP TABLE IF EXISTS public.eas CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- =====================================================
-- USERS & AUTHENTICATION (Username-based)
-- =====================================================

-- User profiles table (extends Supabase Auth)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL, -- Username for login
  email text UNIQUE NOT NULL, -- Still needed for Supabase Auth (use username@internal.local)
  full_name text,
  role text NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'client')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id) -- Track which admin created this user
);

CREATE INDEX idx_profiles_username ON public.profiles(username) WHERE is_active = true;
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- =====================================================
-- API KEYS (for MT5 EA authentication)
-- =====================================================

CREATE TABLE public.api_keys (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  key_hash text UNIQUE NOT NULL, -- SHA-256 hash of the API key
  name text NOT NULL, -- Friendly name for this key
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz -- Optional expiration
);

CREATE INDEX idx_api_keys_hash ON public.api_keys(key_hash) WHERE is_active = true;
CREATE INDEX idx_api_keys_user ON public.api_keys(user_id);

-- =====================================================
-- EXPERT ADVISORS (EAs)
-- =====================================================

CREATE TABLE public.eas (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL, -- URL-friendly identifier
  description text,
  long_description text,
  price decimal(10,2) NOT NULL,
  image_url text,
  backtest_url text,

  -- Manual performance metrics (entered by admin)
  manual_total_profit decimal(15,2),
  manual_win_rate decimal(5,2), -- Percentage (0-100)
  manual_total_trades int,
  manual_avg_profit decimal(15,2),
  manual_max_drawdown decimal(15,2),

  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_eas_published ON public.eas(is_published, created_at DESC);
CREATE INDEX idx_eas_slug ON public.eas(slug);

-- =====================================================
-- MT5 TRADING ACCOUNTS
-- =====================================================

CREATE TABLE public.mt5_accounts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_number bigint NOT NULL, -- MT5 account number
  account_name text, -- Friendly name
  broker text,
  server text,
  currency text NOT NULL DEFAULT 'USD',
  leverage int,

  -- Connection status
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('connected', 'disconnected', 'pending', 'error')),
  last_seen_at timestamptz,

  -- Latest snapshot data (for quick access)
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

-- =====================================================
-- ACCOUNT SNAPSHOTS (Time-series data)
-- =====================================================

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

-- Partition-ready: Consider partitioning by snapshot_time for large datasets
-- ALTER TABLE public.account_snapshots PARTITION BY RANGE (snapshot_time);

-- =====================================================
-- DEALS (Trade history)
-- =====================================================

CREATE TABLE public.deals (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id uuid NOT NULL REFERENCES public.mt5_accounts(id) ON DELETE CASCADE,

  ticket bigint NOT NULL, -- MT5 deal ticket
  order_ticket bigint, -- Related order ticket
  symbol text NOT NULL,
  deal_type text NOT NULL, -- BUY, SELL, etc.
  entry_type text, -- IN, OUT, INOUT

  volume decimal(15,2) NOT NULL, -- Lot size
  price decimal(15,8) NOT NULL,
  profit decimal(15,2) NOT NULL,
  swap decimal(15,2),
  commission decimal(15,2),
  fee decimal(15,2),

  time_msc bigint NOT NULL, -- Deal time in milliseconds
  deal_time timestamptz NOT NULL,

  comment text,

  created_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE(account_id, ticket)
);

CREATE INDEX idx_deals_account ON public.deals(account_id, deal_time DESC);
CREATE INDEX idx_deals_ticket ON public.deals(ticket);
CREATE INDEX idx_deals_symbol ON public.deals(symbol, deal_time DESC);
CREATE INDEX idx_deals_time ON public.deals(deal_time DESC);

-- =====================================================
-- DAILY STATS (Pre-aggregated metrics)
-- =====================================================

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
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mt5_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_stats ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update profiles"
  ON public.profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- API Keys policies
CREATE POLICY "Users can view their own API keys"
  ON public.api_keys FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all API keys"
  ON public.api_keys FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- EAs policies
CREATE POLICY "Anyone can view published EAs"
  ON public.eas FOR SELECT
  USING (is_published = true);

CREATE POLICY "Admins can manage all EAs"
  ON public.eas FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- MT5 Accounts policies
CREATE POLICY "Users can view their own accounts"
  ON public.mt5_accounts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all accounts"
  ON public.mt5_accounts FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Account Snapshots policies
CREATE POLICY "Users can view their own snapshots"
  ON public.account_snapshots FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.mt5_accounts
      WHERE id = account_snapshots.account_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all snapshots"
  ON public.account_snapshots FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Deals policies
CREATE POLICY "Users can view their own deals"
  ON public.deals FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.mt5_accounts
      WHERE id = deals.account_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all deals"
  ON public.deals FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Daily Stats policies
CREATE POLICY "Users can view their own stats"
  ON public.daily_stats FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.mt5_accounts
      WHERE id = daily_stats.account_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all stats"
  ON public.daily_stats FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- TRIGGERS & FUNCTIONS
-- =====================================================

-- Automatically create profile when user is created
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_mt5_accounts_updated_at
  BEFORE UPDATE ON public.mt5_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_eas_updated_at
  BEFORE UPDATE ON public.eas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
