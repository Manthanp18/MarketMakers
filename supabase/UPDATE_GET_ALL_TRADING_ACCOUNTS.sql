-- Update get_all_trading_accounts function to include P/L calculations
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
    p.username as owner_username,
    (SELECT COUNT(*) FROM public.account_access WHERE account_id = a.id)::int as viewer_count,
    -- 30-day P/L: sum of profit from deals in last 30 days
    (
      SELECT COALESCE(SUM(d.profit + d.commission + d.swap), 0)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND d.close_time >= (NOW() - INTERVAL '30 days')
        AND d.close_time IS NOT NULL
    )::decimal(15,2) as pnl_30_days,
    -- Today's P/L: sum of profit from deals today
    (
      SELECT COALESCE(SUM(d.profit + d.commission + d.swap), 0)
      FROM public.deals d
      WHERE d.account_id = a.id
        AND DATE(d.close_time) = CURRENT_DATE
        AND d.close_time IS NOT NULL
    )::decimal(15,2) as pnl_today
  FROM public.mt5_accounts a
  LEFT JOIN public.profiles p ON p.id = COALESCE(a.owner_id, a.user_id)
  ORDER BY a.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
