-- Market Makers Platform Database Schema
-- Designed for scalability: 1,000-5,000+ MT5 accounts

-- Enable necessary extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_cron";

-- =====================================================
-- USERS & AUTHENTICATION
-- =====================================================

-- User profiles table (extends Supabase Auth)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  role text not null default 'client' check (role in ('admin', 'client')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =====================================================
-- API KEYS (for MT5 EA authentication)
-- =====================================================

create table public.api_keys (
  id uuid primary key default uuid_generate_v4(),
  key_hash text unique not null, -- SHA-256 hash of the API key
  name text not null, -- Friendly name for this key
  user_id uuid references public.profiles(id) on delete cascade,
  is_active boolean not null default true,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz -- Optional expiration
);

create index idx_api_keys_hash on public.api_keys(key_hash) where is_active = true;
create index idx_api_keys_user on public.api_keys(user_id);

-- =====================================================
-- MT5 TRADING ACCOUNTS
-- =====================================================

create table public.mt5_accounts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_number bigint not null, -- MT5 account number
  account_name text, -- Friendly name
  broker text,
  server text,
  currency text not null default 'USD',
  leverage int,

  -- Connection status
  status text not null default 'pending' check (status in ('connected', 'delayed', 'offline', 'pending')),
  last_seen_at timestamptz,

  -- Metadata
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique(account_number, broker)
);

create index idx_mt5_accounts_user on public.mt5_accounts(user_id);
create index idx_mt5_accounts_status on public.mt5_accounts(status);
create index idx_mt5_accounts_number on public.mt5_accounts(account_number);

-- =====================================================
-- RAW TRADE DEALS (from MT5)
-- =====================================================

create table public.deals (
  id uuid primary key default uuid_generate_v4(),
  account_id uuid not null references public.mt5_accounts(id) on delete cascade,

  -- MT5 deal data
  ticket bigint not null, -- MT5 ticket number
  order_ticket bigint, -- Related order ticket
  position_id bigint, -- MT5 position ID

  deal_type text not null, -- BUY, SELL, etc.
  entry_type text, -- IN, OUT, INOUT

  symbol text not null,
  volume numeric(18, 2) not null, -- Lots

  open_time timestamptz,
  close_time timestamptz,
  open_price numeric(18, 5),
  close_price numeric(18, 5),

  profit numeric(18, 2) not null,
  commission numeric(18, 2) default 0,
  swap numeric(18, 2) default 0,

  stop_loss numeric(18, 5),
  take_profit numeric(18, 5),

  comment text,
  magic_number bigint,

  created_at timestamptz not null default now(),

  unique(account_id, ticket)
);

-- Indexes for performance
create index idx_deals_account on public.deals(account_id);
create index idx_deals_account_close_time on public.deals(account_id, close_time desc) where close_time is not null;
create index idx_deals_symbol on public.deals(symbol);
create index idx_deals_created on public.deals(created_at desc);

-- Partitioning ready: Can add range partitioning by close_time for very large datasets
-- ALTER TABLE deals PARTITION BY RANGE (close_time);

-- =====================================================
-- ACCOUNT SNAPSHOTS (periodic account state)
-- =====================================================

create table public.account_snapshots (
  id uuid primary key default uuid_generate_v4(),
  account_id uuid not null references public.mt5_accounts(id) on delete cascade,

  -- Account metrics
  balance numeric(18, 2) not null,
  equity numeric(18, 2) not null,
  margin numeric(18, 2),
  free_margin numeric(18, 2),
  margin_level numeric(10, 2),

  profit numeric(18, 2) not null, -- Current floating P/L

  snapshot_time timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index idx_snapshots_account on public.account_snapshots(account_id);
create index idx_snapshots_account_time on public.account_snapshots(account_id, snapshot_time desc);

-- Partitioning ready for large datasets
-- ALTER TABLE account_snapshots PARTITION BY RANGE (snapshot_time);

-- =====================================================
-- DAILY AGGREGATED STATS (pre-computed for dashboard)
-- =====================================================

create table public.daily_account_stats (
  id uuid primary key default uuid_generate_v4(),
  account_id uuid not null references public.mt5_accounts(id) on delete cascade,
  date date not null,

  -- Daily metrics
  starting_balance numeric(18, 2) not null,
  ending_balance numeric(18, 2) not null,
  starting_equity numeric(18, 2) not null,
  ending_equity numeric(18, 2) not null,

  total_profit numeric(18, 2) not null default 0,
  total_loss numeric(18, 2) not null default 0,
  net_profit numeric(18, 2) not null default 0,

  total_trades int not null default 0,
  winning_trades int not null default 0,
  losing_trades int not null default 0,

  total_commission numeric(18, 2) not null default 0,
  total_swap numeric(18, 2) not null default 0,

  max_drawdown numeric(18, 2),
  max_equity numeric(18, 2),
  min_equity numeric(18, 2),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique(account_id, date)
);

create index idx_daily_stats_account on public.daily_account_stats(account_id);
create index idx_daily_stats_account_date on public.daily_account_stats(account_id, date desc);
create index idx_daily_stats_date on public.daily_account_stats(date desc);

-- =====================================================
-- EXPERT ADVISORS (EA Store Products)
-- =====================================================

create table public.eas (
  id uuid primary key default uuid_generate_v4(),

  -- Product details
  name text not null,
  slug text unique not null,
  description text,
  long_description text,

  -- Pricing & availability
  price numeric(10, 2),
  is_published boolean not null default false,

  -- Manual P&L data (entered by admin, NOT from client accounts)
  manual_total_profit numeric(18, 2),
  manual_win_rate numeric(5, 2),
  manual_total_trades int,
  manual_backtest_data jsonb, -- Can store chart data, etc.

  -- Media
  image_url text,
  backtest_file_url text,

  -- Metadata
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_eas_published on public.eas(is_published, created_at desc);
create index idx_eas_slug on public.eas(slug);

-- =====================================================
-- EA SETTINGS (configuration for deployed EAs)
-- =====================================================

create table public.ea_settings (
  id uuid primary key default uuid_generate_v4(),
  ea_id uuid not null references public.eas(id) on delete cascade,
  account_id uuid references public.mt5_accounts(id) on delete cascade,

  -- Settings as JSON
  settings jsonb not null default '{}',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_ea_settings_ea on public.ea_settings(ea_id);
create index idx_ea_settings_account on public.ea_settings(account_id);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.api_keys enable row level security;
alter table public.mt5_accounts enable row level security;
alter table public.deals enable row level security;
alter table public.account_snapshots enable row level security;
alter table public.daily_account_stats enable row level security;
alter table public.eas enable row level security;
alter table public.ea_settings enable row level security;

-- Helper function to check if user is admin
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer;

-- Profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Admins can do anything with profiles"
  on public.profiles for all
  using (public.is_admin());

-- MT5 Accounts policies
create policy "Users can view own accounts"
  on public.mt5_accounts for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins can manage all accounts"
  on public.mt5_accounts for all
  using (public.is_admin());

-- Deals policies
create policy "Users can view own deals"
  on public.deals for select
  using (
    exists (
      select 1 from public.mt5_accounts
      where id = deals.account_id and user_id = auth.uid()
    ) or public.is_admin()
  );

create policy "Admins can manage all deals"
  on public.deals for all
  using (public.is_admin());

-- Account Snapshots policies
create policy "Users can view own snapshots"
  on public.account_snapshots for select
  using (
    exists (
      select 1 from public.mt5_accounts
      where id = account_snapshots.account_id and user_id = auth.uid()
    ) or public.is_admin()
  );

create policy "Admins can manage all snapshots"
  on public.account_snapshots for all
  using (public.is_admin());

-- Daily Stats policies
create policy "Users can view own stats"
  on public.daily_account_stats for select
  using (
    exists (
      select 1 from public.mt5_accounts
      where id = daily_account_stats.account_id and user_id = auth.uid()
    ) or public.is_admin()
  );

create policy "Admins can manage all stats"
  on public.daily_account_stats for all
  using (public.is_admin());

-- EAs policies (public can view published EAs)
create policy "Anyone can view published EAs"
  on public.eas for select
  using (is_published = true or public.is_admin());

create policy "Admins can manage EAs"
  on public.eas for all
  using (public.is_admin());

-- EA Settings policies
create policy "Users can view own EA settings"
  on public.ea_settings for select
  using (
    exists (
      select 1 from public.mt5_accounts
      where id = ea_settings.account_id and user_id = auth.uid()
    ) or public.is_admin()
  );

create policy "Admins can manage all EA settings"
  on public.ea_settings for all
  using (public.is_admin());

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Apply updated_at trigger to relevant tables
create trigger set_updated_at before update on public.profiles
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.mt5_accounts
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.daily_account_stats
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.eas
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.ea_settings
  for each row execute function public.handle_updated_at();

-- Function to automatically update account status based on last_seen_at
create or replace function public.update_account_status()
returns void as $$
begin
  update public.mt5_accounts
  set status = case
    when last_seen_at > now() - interval '10 minutes' then 'connected'
    when last_seen_at > now() - interval '30 minutes' then 'delayed'
    else 'offline'
  end
  where status != 'pending';
end;
$$ language plpgsql;

-- =====================================================
-- SCHEDULED JOBS (pg_cron)
-- =====================================================

-- Update account statuses every 5 minutes
-- Run this after Supabase setup:
-- select cron.schedule('update-account-statuses', '*/5 * * * *', 'select public.update_account_status()');

-- Cleanup old snapshots (keep only 30 days)
-- select cron.schedule('cleanup-old-snapshots', '0 2 * * *',
--   'delete from public.account_snapshots where snapshot_time < now() - interval ''30 days''');

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Additional composite indexes for common queries
create index idx_deals_account_symbol_time on public.deals(account_id, symbol, close_time desc);
create index idx_snapshots_time on public.account_snapshots(snapshot_time desc);

-- =====================================================
-- AUTH TRIGGERS
-- =====================================================

-- Function to create profile on user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'client' -- Default role
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to create profile automatically
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================
-- SAMPLE DATA (for testing)
-- =====================================================

-- This will be populated via admin panel or seed script
