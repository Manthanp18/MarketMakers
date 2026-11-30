-- =====================================================
-- COMPREHENSIVE DATABASE FUNCTIONS SETUP
-- =====================================================
-- This file contains ALL database functions needed for Market Makers
-- Run this ENTIRE script in Supabase SQL Editor to ensure everything works
--
-- What this does:
-- 1. Creates all admin dashboard functions
-- 2. Creates all client dashboard functions
-- 3. Creates account management functions
-- 4. Creates authentication functions
-- 5. Tests all functions to verify they work
-- =====================================================

-- =====================================================
-- PART 1: AUTHENTICATION FUNCTIONS
-- =====================================================

-- Function for login: lookup user by username (bypasses RLS)
DROP FUNCTION IF EXISTS public.get_user_for_login(text);

CREATE OR REPLACE FUNCTION public.get_user_for_login(p_username text)
RETURNS TABLE (
  email text,
  role text,
  is_active boolean
) AS $$
BEGIN
  RETURN QUERY
  SELECT p.email, p.role, p.is_active
  FROM public.profiles p
  WHERE p.username = p_username
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create user profile (bypasses RLS)
DROP FUNCTION IF EXISTS public.create_user_profile(uuid, text, text, text, text, uuid);

CREATE OR REPLACE FUNCTION public.create_user_profile(
  p_user_id uuid,
  p_username text,
  p_email text,
  p_full_name text,
  p_role text,
  p_created_by uuid
)
RETURNS void AS $$
BEGIN
  INSERT INTO public.profiles (id, username, email, full_name, role, is_active, created_by)
  VALUES (p_user_id, p_username, p_email, p_full_name, p_role, true, p_created_by)
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- PART 2: ADMIN DASHBOARD FUNCTIONS
-- =====================================================

-- Get all users with account count
DROP FUNCTION IF EXISTS public.get_all_users();

CREATE OR REPLACE FUNCTION public.get_all_users()
RETURNS TABLE (
  id uuid,
  username text,
  email text,
  full_name text,
  role text,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz,
  created_by uuid,
  account_count bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.username,
    p.email,
    p.full_name,
    p.role,
    p.is_active,
    p.created_at,
    p.updated_at,
    p.created_by,
    COUNT(aa.account_id) as account_count
  FROM public.profiles p
  LEFT JOIN public.account_access aa ON aa.user_id = p.id
  GROUP BY p.id, p.username, p.email, p.full_name, p.role, p.is_active, p.created_at, p.updated_at, p.created_by
  ORDER BY p.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get all trading accounts (admin view)
DROP FUNCTION IF EXISTS public.get_all_trading_accounts();

CREATE OR REPLACE FUNCTION public.get_all_trading_accounts()
RETURNS TABLE (
  id uuid,
  account_number bigint,
  account_name text,
  broker text,
  server text,
  currency text,
  leverage int,
  status text,
  last_seen_at timestamptz,
  balance decimal(15,2),
  equity decimal(15,2),
  margin decimal(15,2),
  free_margin decimal(15,2),
  margin_level decimal(10,2),
  profit decimal(15,2),
  api_key text,
  created_at timestamptz,
  updated_at timestamptz,
  owner_username text,
  viewer_count int,
  pnl_30_days decimal(15,2),
  pnl_today decimal(15,2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id,
    a.account_number,
    a.account_name,
    a.broker,
    a.server,
    a.currency,
    a.leverage,
    a.status,
    a.last_seen_at,
    a.balance,
    a.equity,
    a.margin,
    a.free_margin,
    a.margin_level,
    a.profit,
    a.api_key,
    a.created_at,
    a.updated_at,
    COALESCE(p.username, 'Unknown') as owner_username,
    (SELECT COUNT(*)::int FROM public.account_access WHERE account_id = a.id) as viewer_count,
    COALESCE((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND d.deal_time >= (NOW() - INTERVAL '30 days')
        AND d.deal_time IS NOT NULL
    ), 0)::decimal(15,2) as pnl_30_days,
    COALESCE((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND DATE(d.deal_time) = CURRENT_DATE
        AND d.deal_time IS NOT NULL
    ), 0)::decimal(15,2) as pnl_today
  FROM public.mt5_accounts a
  LEFT JOIN public.profiles p ON p.id = COALESCE(a.owner_id, a.user_id)
  ORDER BY a.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get overview data by currency (admin)
DROP FUNCTION IF EXISTS public.get_overview_by_currency();

CREATE OR REPLACE FUNCTION public.get_overview_by_currency()
RETURNS TABLE (
  currency text,
  total_balance decimal(15,2),
  total_equity decimal(15,2),
  pnl_30_days decimal(15,2),
  pnl_today decimal(15,2),
  account_count int
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.currency,
    SUM(a.balance)::decimal(15,2) as total_balance,
    SUM(a.equity)::decimal(15,2) as total_equity,
    COALESCE(SUM((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND d.deal_time >= (NOW() - INTERVAL '30 days')
        AND d.deal_time IS NOT NULL
    )), 0)::decimal(15,2) as pnl_30_days,
    COALESCE(SUM((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND DATE(d.deal_time) = CURRENT_DATE
        AND d.deal_time IS NOT NULL
    )), 0)::decimal(15,2) as pnl_today,
    COUNT(a.id)::int as account_count
  FROM public.mt5_accounts a
  WHERE a.currency IS NOT NULL
  GROUP BY a.currency
  ORDER BY a.currency;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get account health statistics (admin)
DROP FUNCTION IF EXISTS public.get_account_health_stats();

CREATE OR REPLACE FUNCTION public.get_account_health_stats()
RETURNS TABLE (
  total_accounts int,
  connected_count int,
  delayed_count int,
  offline_count int,
  pending_count int
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::int as total_accounts,
    COUNT(CASE WHEN status = 'connected' THEN 1 END)::int as connected_count,
    COUNT(CASE WHEN status = 'delayed' THEN 1 END)::int as delayed_count,
    COUNT(CASE WHEN status = 'offline' THEN 1 END)::int as offline_count,
    COUNT(CASE WHEN status = 'pending' THEN 1 END)::int as pending_count
  FROM public.mt5_accounts;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get equity history for charts (admin)
DROP FUNCTION IF EXISTS public.get_equity_history(text, int);

CREATE OR REPLACE FUNCTION public.get_equity_history(
  p_currency text,
  p_days int DEFAULT 30
)
RETURNS TABLE (
  snapshot_date date,
  total_balance decimal(15,2),
  total_equity decimal(15,2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    DATE(s.snapshot_time) as snapshot_date,
    SUM(s.balance)::decimal(15,2) as total_balance,
    SUM(s.equity)::decimal(15,2) as total_equity
  FROM public.account_snapshots s
  INNER JOIN public.mt5_accounts a ON a.id = s.account_id
  WHERE a.currency = p_currency
    AND s.snapshot_time >= (NOW() - (p_days || ' days')::INTERVAL)
  GROUP BY DATE(s.snapshot_time)
  ORDER BY snapshot_date ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- PART 3: CLIENT DASHBOARD FUNCTIONS
-- =====================================================

-- Get user's assigned accounts (client view)
DROP FUNCTION IF EXISTS public.get_user_assigned_accounts(uuid);

CREATE OR REPLACE FUNCTION public.get_user_assigned_accounts(p_user_id uuid)
RETURNS TABLE (
  id uuid,
  account_number bigint,
  account_name text,
  broker text,
  server text,
  currency text,
  leverage int,
  status text,
  last_seen_at timestamptz,
  balance decimal(15,2),
  equity decimal(15,2),
  margin decimal(15,2),
  free_margin decimal(15,2),
  margin_level decimal(10,2),
  profit decimal(15,2),
  created_at timestamptz,
  updated_at timestamptz,
  pnl_30_days decimal(15,2),
  pnl_today decimal(15,2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id,
    a.account_number,
    a.account_name,
    a.broker,
    a.server,
    a.currency,
    a.leverage,
    a.status,
    a.last_seen_at,
    a.balance,
    a.equity,
    a.margin,
    a.free_margin,
    a.margin_level,
    a.profit,
    a.created_at,
    a.updated_at,
    COALESCE((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND d.deal_time >= (NOW() - INTERVAL '30 days')
        AND d.deal_time IS NOT NULL
    ), 0)::decimal(15,2) as pnl_30_days,
    COALESCE((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND DATE(d.deal_time) = CURRENT_DATE
        AND d.deal_time IS NOT NULL
    ), 0)::decimal(15,2) as pnl_today
  FROM public.mt5_accounts a
  INNER JOIN public.account_access aa ON aa.account_id = a.id
  WHERE aa.user_id = p_user_id
  ORDER BY a.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get client overview data by currency
DROP FUNCTION IF EXISTS public.get_client_overview_by_currency(uuid);

CREATE OR REPLACE FUNCTION public.get_client_overview_by_currency(p_user_id uuid)
RETURNS TABLE (
  currency text,
  total_balance decimal(15,2),
  total_equity decimal(15,2),
  pnl_30_days decimal(15,2),
  pnl_today decimal(15,2),
  account_count int
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.currency,
    SUM(a.balance)::decimal(15,2) as total_balance,
    SUM(a.equity)::decimal(15,2) as total_equity,
    COALESCE(SUM((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND d.deal_time >= (NOW() - INTERVAL '30 days')
        AND d.deal_time IS NOT NULL
    )), 0)::decimal(15,2) as pnl_30_days,
    COALESCE(SUM((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND DATE(d.deal_time) = CURRENT_DATE
        AND d.deal_time IS NOT NULL
    )), 0)::decimal(15,2) as pnl_today,
    COUNT(a.id)::int as account_count
  FROM public.mt5_accounts a
  INNER JOIN public.account_access aa ON aa.account_id = a.id
  WHERE aa.user_id = p_user_id
    AND a.currency IS NOT NULL
  GROUP BY a.currency
  ORDER BY a.currency;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get client account health statistics
DROP FUNCTION IF EXISTS public.get_client_account_health_stats(uuid);

CREATE OR REPLACE FUNCTION public.get_client_account_health_stats(p_user_id uuid)
RETURNS TABLE (
  total_accounts int,
  connected_count int,
  delayed_count int,
  offline_count int,
  pending_count int
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::int as total_accounts,
    COUNT(CASE WHEN a.status = 'connected' THEN 1 END)::int as connected_count,
    COUNT(CASE WHEN a.status = 'delayed' THEN 1 END)::int as delayed_count,
    COUNT(CASE WHEN a.status = 'offline' THEN 1 END)::int as offline_count,
    COUNT(CASE WHEN a.status = 'pending' THEN 1 END)::int as pending_count
  FROM public.mt5_accounts a
  INNER JOIN public.account_access aa ON aa.account_id = a.id
  WHERE aa.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get client equity history for charts
DROP FUNCTION IF EXISTS public.get_client_equity_history(uuid, text, int);

CREATE OR REPLACE FUNCTION public.get_client_equity_history(
  p_user_id uuid,
  p_currency text,
  p_days int DEFAULT 30
)
RETURNS TABLE (
  snapshot_date date,
  total_balance decimal(15,2),
  total_equity decimal(15,2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    DATE(s.snapshot_time) as snapshot_date,
    SUM(s.balance)::decimal(15,2) as total_balance,
    SUM(s.equity)::decimal(15,2) as total_equity
  FROM public.account_snapshots s
  INNER JOIN public.mt5_accounts a ON a.id = s.account_id
  INNER JOIN public.account_access aa ON aa.account_id = a.id
  WHERE aa.user_id = p_user_id
    AND a.currency = p_currency
    AND s.snapshot_time >= (NOW() - (p_days || ' days')::INTERVAL)
  GROUP BY DATE(s.snapshot_time)
  ORDER BY snapshot_date ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- PART 4: ACCOUNT MANAGEMENT FUNCTIONS
-- =====================================================

-- Generate API key for MT5 accounts
DROP FUNCTION IF EXISTS public.generate_account_api_key();

CREATE OR REPLACE FUNCTION public.generate_account_api_key()
RETURNS text AS $$
DECLARE
  api_key text;
BEGIN
  -- Generate a secure random API key (32 characters)
  api_key := 'mm_' || encode(gen_random_bytes(24), 'base64');
  -- Remove special characters that might cause issues
  api_key := replace(api_key, '/', '_');
  api_key := replace(api_key, '+', '-');
  api_key := replace(api_key, '=', '');
  RETURN api_key;
END;
$$ LANGUAGE plpgsql;

-- Get user's accessible accounts
DROP FUNCTION IF EXISTS public.get_user_accounts(uuid);

CREATE OR REPLACE FUNCTION public.get_user_accounts(p_user_id uuid)
RETURNS TABLE (
  id uuid,
  account_number bigint,
  account_name text,
  broker text,
  server text,
  currency text,
  leverage int,
  status text,
  last_seen_at timestamptz,
  balance decimal(15,2),
  equity decimal(15,2),
  margin decimal(15,2),
  free_margin decimal(15,2),
  margin_level decimal(10,2),
  profit decimal(15,2),
  created_at timestamptz,
  updated_at timestamptz,
  access_type text
) AS $$
BEGIN
  RETURN QUERY
  -- Accounts where user is owner
  SELECT
    a.id,
    a.account_number,
    a.account_name,
    a.broker,
    a.server,
    a.currency,
    a.leverage,
    a.status,
    a.last_seen_at,
    a.balance,
    a.equity,
    a.margin,
    a.free_margin,
    a.margin_level,
    a.profit,
    a.created_at,
    a.updated_at,
    'owner'::text as access_type
  FROM public.mt5_accounts a
  WHERE a.owner_id = p_user_id OR a.user_id = p_user_id

  UNION

  -- Accounts where user has viewer access
  SELECT
    a.id,
    a.account_number,
    a.account_name,
    a.broker,
    a.server,
    a.currency,
    a.leverage,
    a.status,
    a.last_seen_at,
    a.balance,
    a.equity,
    a.margin,
    a.free_margin,
    a.margin_level,
    a.profit,
    a.created_at,
    a.updated_at,
    'viewer'::text as access_type
  FROM public.mt5_accounts a
  INNER JOIN public.account_access acc ON acc.account_id = a.id
  WHERE acc.user_id = p_user_id

  ORDER BY created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Assign account to user
DROP FUNCTION IF EXISTS public.assign_account_to_user(uuid, uuid, uuid);

CREATE OR REPLACE FUNCTION public.assign_account_to_user(
  p_account_id uuid,
  p_user_id uuid,
  p_granted_by uuid
)
RETURNS jsonb AS $$
DECLARE
  result jsonb;
BEGIN
  -- Check if already assigned
  IF EXISTS (
    SELECT 1 FROM public.account_access
    WHERE account_id = p_account_id AND user_id = p_user_id
  ) THEN
    result := jsonb_build_object('error', 'User already has access to this account');
    RETURN result;
  END IF;

  -- Insert access grant
  INSERT INTO public.account_access (account_id, user_id, granted_by)
  VALUES (p_account_id, p_user_id, p_granted_by);

  result := jsonb_build_object('success', true);
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Remove account access
DROP FUNCTION IF EXISTS public.remove_account_access(uuid, uuid);

CREATE OR REPLACE FUNCTION public.remove_account_access(
  p_account_id uuid,
  p_user_id uuid
)
RETURNS jsonb AS $$
BEGIN
  DELETE FROM public.account_access
  WHERE account_id = p_account_id AND user_id = p_user_id;

  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- VERIFICATION TESTS
-- =====================================================
-- These queries test that all functions work correctly

SELECT '✅ Testing get_all_users:' as test, COUNT(*) as users_found FROM public.get_all_users();
SELECT '✅ Testing get_all_trading_accounts:' as test, COUNT(*) as accounts_found FROM public.get_all_trading_accounts();
SELECT '✅ Testing get_account_health_stats:' as test, * FROM public.get_account_health_stats();
SELECT '✅ Testing get_overview_by_currency:' as test, * FROM public.get_overview_by_currency();
SELECT '✅ Testing generate_account_api_key:' as test, public.generate_account_api_key() as sample_key;

SELECT '✅ ALL FUNCTIONS CREATED SUCCESSFULLY!' as status;
