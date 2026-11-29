-- COMPLETE SETUP: All database functions for the application
-- Run this entire script in Supabase SQL Editor

-- =====================================================
-- 1. Function: Get all users with account count
-- =====================================================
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

-- =====================================================
-- 2. Function: Get all trading accounts (admin view)
-- =====================================================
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

-- =====================================================
-- 3. Function: Get user's assigned accounts (client view)
-- =====================================================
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

-- =====================================================
-- 4. Function: Get overview data by currency (admin)
-- =====================================================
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

-- =====================================================
-- 5. Function: Get account health statistics (admin)
-- =====================================================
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

-- =====================================================
-- 6. Function: Get equity history for charts (admin)
-- =====================================================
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
-- Test all functions
-- =====================================================
SELECT 'get_all_users:' as test, COUNT(*) as result FROM public.get_all_users();
SELECT 'get_all_trading_accounts:' as test, COUNT(*) as result FROM public.get_all_trading_accounts();
SELECT 'get_account_health_stats:' as test, * FROM public.get_account_health_stats();
SELECT 'get_overview_by_currency:' as test, * FROM public.get_overview_by_currency();

-- To test get_user_assigned_accounts, replace 'USER_ID_HERE' with an actual user ID:
-- SELECT * FROM public.get_user_assigned_accounts('USER_ID_HERE');
