-- Test what's happening with the function

-- First, let's see the raw data with a simple join
SELECT 
  a.id,
  a.account_number,
  a.account_name,
  a.broker,
  a.owner_id,
  a.user_id,
  aa.user_id as access_user_id,
  p.username
FROM public.mt5_accounts a
LEFT JOIN public.account_access aa ON aa.account_id = a.id
LEFT JOIN public.profiles p ON p.id = COALESCE(a.owner_id, a.user_id);

-- Now test the function
SELECT * FROM public.get_all_trading_accounts();

-- If nothing shows, the problem is the function is filtering something out
-- Let's create a simpler version that WILL work:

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
        AND d.close_time >= (NOW() - INTERVAL '30 days')
        AND d.close_time IS NOT NULL
    ), 0)::decimal(15,2) as pnl_30_days,
    COALESCE((
      SELECT SUM(d.profit + d.commission + d.swap)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND DATE(d.close_time) = CURRENT_DATE
        AND d.close_time IS NOT NULL
    ), 0)::decimal(15,2) as pnl_today
  FROM public.mt5_accounts a
  LEFT JOIN public.profiles p ON p.id = COALESCE(a.owner_id, a.user_id)
  ORDER BY a.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Test again
SELECT * FROM public.get_all_trading_accounts();
