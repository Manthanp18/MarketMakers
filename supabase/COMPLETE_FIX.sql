-- COMPLETE FIX FOR TRADING ACCOUNTS NOT APPEARING
-- Run this entire script in Supabase SQL Editor

-- =====================================================
-- STEP 1: DIAGNOSTIC - Check what data exists
-- =====================================================

-- Check accounts in mt5_accounts
SELECT 'MT5 ACCOUNTS:' as step, COUNT(*) as count FROM public.mt5_accounts;

-- Check account_access entries
SELECT 'ACCOUNT ACCESS ENTRIES:' as step, COUNT(*) as count FROM public.account_access;

-- Check if accounts are missing access entries
SELECT
  'ACCOUNTS WITHOUT ACCESS:' as step,
  COUNT(*) as count
FROM public.mt5_accounts a
LEFT JOIN public.account_access aa ON aa.account_id = a.id
WHERE aa.account_id IS NULL;

-- =====================================================
-- STEP 2: FIX - Create missing account_access entries
-- =====================================================

INSERT INTO public.account_access (account_id, user_id, granted_by)
SELECT
  a.id as account_id,
  COALESCE(a.owner_id, a.user_id) as user_id,
  COALESCE(a.owner_id, a.user_id) as granted_by
FROM public.mt5_accounts a
WHERE NOT EXISTS (
  SELECT 1 FROM public.account_access aa
  WHERE aa.account_id = a.id
    AND aa.user_id = COALESCE(a.owner_id, a.user_id)
)
AND COALESCE(a.owner_id, a.user_id) IS NOT NULL
ON CONFLICT (account_id, user_id) DO NOTHING;

-- =====================================================
-- STEP 3: RECREATE get_all_trading_accounts() function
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
-- STEP 4: VERIFY - Test the function
-- =====================================================

SELECT 'FUNCTION TEST:' as step, COUNT(*) as accounts_returned
FROM public.get_all_trading_accounts();

-- Show all account details
SELECT * FROM public.get_all_trading_accounts();
