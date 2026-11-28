-- Daily Aggregation Function
-- This function computes daily statistics from raw deals and snapshots

create or replace function public.aggregate_daily_stats(target_date date)
returns void as $$
declare
  account_record record;
begin
  -- Loop through all accounts
  for account_record in
    select id from public.mt5_accounts
  loop
    -- Get snapshots for this account on this date
    declare
      starting_snapshot record;
      ending_snapshot record;
      day_deals record;
    begin
      -- Get first snapshot of the day
      select * into starting_snapshot
      from public.account_snapshots
      where account_id = account_record.id
        and date(snapshot_time) = target_date
      order by snapshot_time asc
      limit 1;

      -- Get last snapshot of the day
      select * into ending_snapshot
      from public.account_snapshots
      where account_id = account_record.id
        and date(snapshot_time) = target_date
      order by snapshot_time desc
      limit 1;

      -- Skip if no snapshots for this day
      if starting_snapshot is null or ending_snapshot is null then
        continue;
      end if;

      -- Aggregate deals for this day
      select
        count(*) as total_trades,
        count(*) filter (where profit > 0) as winning_trades,
        count(*) filter (where profit < 0) as losing_trades,
        sum(profit) filter (where profit > 0) as total_profit,
        abs(sum(profit) filter (where profit < 0)) as total_loss,
        sum(profit) as net_profit,
        sum(commission) as total_commission,
        sum(swap) as total_swap
      into day_deals
      from public.deals
      where account_id = account_record.id
        and close_time is not null
        and date(close_time) = target_date;

      -- Calculate max/min equity from snapshots
      declare
        max_eq numeric;
        min_eq numeric;
        max_dd numeric;
      begin
        select max(equity), min(equity)
        into max_eq, min_eq
        from public.account_snapshots
        where account_id = account_record.id
          and date(snapshot_time) = target_date;

        -- Simple drawdown calculation (can be improved)
        max_dd := max_eq - min_eq;

        -- Upsert daily stats
        insert into public.daily_account_stats (
          account_id,
          date,
          starting_balance,
          ending_balance,
          starting_equity,
          ending_equity,
          total_profit,
          total_loss,
          net_profit,
          total_trades,
          winning_trades,
          losing_trades,
          total_commission,
          total_swap,
          max_drawdown,
          max_equity,
          min_equity
        ) values (
          account_record.id,
          target_date,
          starting_snapshot.balance,
          ending_snapshot.balance,
          starting_snapshot.equity,
          ending_snapshot.equity,
          coalesce(day_deals.total_profit, 0),
          coalesce(day_deals.total_loss, 0),
          coalesce(day_deals.net_profit, 0),
          coalesce(day_deals.total_trades, 0),
          coalesce(day_deals.winning_trades, 0),
          coalesce(day_deals.losing_trades, 0),
          coalesce(day_deals.total_commission, 0),
          coalesce(day_deals.total_swap, 0),
          max_dd,
          max_eq,
          min_eq
        )
        on conflict (account_id, date)
        do update set
          starting_balance = excluded.starting_balance,
          ending_balance = excluded.ending_balance,
          starting_equity = excluded.starting_equity,
          ending_equity = excluded.ending_equity,
          total_profit = excluded.total_profit,
          total_loss = excluded.total_loss,
          net_profit = excluded.net_profit,
          total_trades = excluded.total_trades,
          winning_trades = excluded.winning_trades,
          losing_trades = excluded.losing_trades,
          total_commission = excluded.total_commission,
          total_swap = excluded.total_swap,
          max_drawdown = excluded.max_drawdown,
          max_equity = excluded.max_equity,
          min_equity = excluded.min_equity,
          updated_at = now();
      end;
    end;
  end loop;
end;
$$ language plpgsql;

-- Wrapper function to aggregate yesterday's data
create or replace function public.aggregate_yesterday()
returns void as $$
begin
  perform public.aggregate_daily_stats(current_date - interval '1 day');
end;
$$ language plpgsql;

-- Schedule this to run daily at 00:30 (after midnight UTC)
-- Run this in Supabase SQL Editor:
/*
select cron.schedule(
  'daily-aggregation',
  '30 0 * * *',
  'select public.aggregate_yesterday()'
);
*/

-- Cleanup old snapshots (keep 30 days)
create or replace function public.cleanup_old_snapshots()
returns void as $$
begin
  delete from public.account_snapshots
  where snapshot_time < now() - interval '30 days';
end;
$$ language plpgsql;

-- Schedule cleanup to run daily at 02:00
/*
select cron.schedule(
  'cleanup-old-snapshots',
  '0 2 * * *',
  'select public.cleanup_old_snapshots()'
);
*/

-- Manual aggregation for a date range
-- Usage: select public.aggregate_date_range('2024-01-01', '2024-01-31');
create or replace function public.aggregate_date_range(start_date date, end_date date)
returns void as $$
declare
  current_date date;
begin
  current_date := start_date;
  while current_date <= end_date loop
    perform public.aggregate_daily_stats(current_date);
    current_date := current_date + interval '1 day';
  end loop;
end;
$$ language plpgsql;
