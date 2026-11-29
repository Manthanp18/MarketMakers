-- SQL functions for client overview dashboard
-- Run this in Supabase SQL Editor (after COMPLETE_FUNCTIONS_SETUP.sql)

-- =====================================================
-- Function: Get client overview data by currency
-- =====================================================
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

-- =====================================================
-- Function: Get client account health statistics
-- =====================================================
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

-- =====================================================
-- Function: Get client equity history for charts
-- =====================================================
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

-- Test the functions (replace USER_ID with actual user ID)
-- SELECT * FROM public.get_client_overview_by_currency('USER_ID');
-- SELECT * FROM public.get_client_account_health_stats('USER_ID');
-- SELECT * FROM public.get_client_equity_history('USER_ID', 'USD', 30);
