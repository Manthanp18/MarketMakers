// Database setup script
// Run this to create all tables and policies

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function runSQL(sql, description) {
  console.log(`\n${description}...`);
  const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

  if (error) {
    console.error(`❌ Error: ${error.message}`);
    return false;
  }

  console.log(`✅ Success`);
  return true;
}

async function setupDatabase() {
  console.log('🚀 Setting up database schema...\n');

  // Step 1: Drop everything
  await runSQL(`
    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users CASCADE;
    DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles CASCADE;
    DROP TRIGGER IF EXISTS update_mt5_accounts_updated_at ON public.mt5_accounts CASCADE;
    DROP TRIGGER IF EXISTS update_eas_updated_at ON public.eas CASCADE;
  `, 'Dropping triggers');

  await runSQL(`
    DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
    DROP FUNCTION IF EXISTS public.update_updated_at() CASCADE;
    DROP FUNCTION IF EXISTS public.update_account_status() CASCADE;
    DROP FUNCTION IF EXISTS public.aggregate_yesterday() CASCADE;
    DROP FUNCTION IF EXISTS public.aggregate_daily_stats(date) CASCADE;
    DROP FUNCTION IF EXISTS public.aggregate_date_range(date, date) CASCADE;
    DROP FUNCTION IF EXISTS public.cleanup_old_snapshots() CASCADE;
  `, 'Dropping functions');

  await runSQL(`
    DROP TABLE IF EXISTS public.daily_stats CASCADE;
    DROP TABLE IF EXISTS public.deals CASCADE;
    DROP TABLE IF EXISTS public.account_snapshots CASCADE;
    DROP TABLE IF EXISTS public.mt5_accounts CASCADE;
    DROP TABLE IF EXISTS public.api_keys CASCADE;
    DROP TABLE IF EXISTS public.eas CASCADE;
    DROP TABLE IF EXISTS public.profiles CASCADE;
  `, 'Dropping tables');

  // Step 2: Create tables
  await runSQL(`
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
  `, 'Creating profiles table');

  await runSQL(`
    CREATE INDEX idx_profiles_username ON public.profiles(username) WHERE is_active = true;
    CREATE INDEX idx_profiles_role ON public.profiles(role);
  `, 'Creating profiles indexes');

  await runSQL(`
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
  `, 'Creating api_keys table');

  await runSQL(`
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
  `, 'Creating eas table');

  await runSQL(`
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
  `, 'Creating mt5_accounts table');

  await runSQL(`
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
  `, 'Creating account_snapshots table');

  await runSQL(`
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
  `, 'Creating deals table');

  await runSQL(`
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
  `, 'Creating daily_stats table');

  // Step 3: Create indexes
  await runSQL(`
    CREATE INDEX idx_api_keys_hash ON public.api_keys(key_hash) WHERE is_active = true;
    CREATE INDEX idx_api_keys_user ON public.api_keys(user_id);
    CREATE INDEX idx_eas_published ON public.eas(is_published, created_at DESC);
    CREATE INDEX idx_eas_slug ON public.eas(slug);
    CREATE INDEX idx_mt5_accounts_user ON public.mt5_accounts(user_id);
    CREATE INDEX idx_mt5_accounts_number ON public.mt5_accounts(account_number);
    CREATE INDEX idx_mt5_accounts_status ON public.mt5_accounts(status, last_seen_at DESC);
    CREATE INDEX idx_snapshots_account_time ON public.account_snapshots(account_id, snapshot_time DESC);
    CREATE INDEX idx_snapshots_time ON public.account_snapshots(snapshot_time DESC);
    CREATE INDEX idx_deals_account ON public.deals(account_id, deal_time DESC);
    CREATE INDEX idx_deals_ticket ON public.deals(ticket);
    CREATE INDEX idx_deals_symbol ON public.deals(symbol, deal_time DESC);
    CREATE INDEX idx_deals_time ON public.deals(deal_time DESC);
    CREATE INDEX idx_daily_stats_account_date ON public.daily_stats(account_id, stat_date DESC);
    CREATE INDEX idx_daily_stats_date ON public.daily_stats(stat_date DESC);
  `, 'Creating indexes');

  // Step 4: Enable RLS
  await runSQL(`
    ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.eas ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.mt5_accounts ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.account_snapshots ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.daily_stats ENABLE ROW LEVEL SECURITY;
  `, 'Enabling RLS');

  // Step 5: Create policies
  await runSQL(`
    CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
    CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
    CREATE POLICY "Admins can insert profiles" ON public.profiles FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
    CREATE POLICY "Admins can update profiles" ON public.profiles FOR UPDATE USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
  `, 'Creating profiles policies');

  await runSQL(`
    CREATE POLICY "Users can view their own API keys" ON public.api_keys FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Admins can manage all API keys" ON public.api_keys FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
  `, 'Creating API keys policies');

  await runSQL(`
    CREATE POLICY "Anyone can view published EAs" ON public.eas FOR SELECT USING (is_published = true);
    CREATE POLICY "Admins can manage all EAs" ON public.eas FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
  `, 'Creating EAs policies');

  await runSQL(`
    CREATE POLICY "Users can view their own accounts" ON public.mt5_accounts FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Admins can manage all accounts" ON public.mt5_accounts FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
  `, 'Creating MT5 accounts policies');

  await runSQL(`
    CREATE POLICY "Users can view their own snapshots" ON public.account_snapshots FOR SELECT USING (EXISTS (SELECT 1 FROM public.mt5_accounts WHERE id = account_snapshots.account_id AND user_id = auth.uid()));
    CREATE POLICY "Admins can manage all snapshots" ON public.account_snapshots FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
  `, 'Creating snapshots policies');

  await runSQL(`
    CREATE POLICY "Users can view their own deals" ON public.deals FOR SELECT USING (EXISTS (SELECT 1 FROM public.mt5_accounts WHERE id = deals.account_id AND user_id = auth.uid()));
    CREATE POLICY "Admins can manage all deals" ON public.deals FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
  `, 'Creating deals policies');

  await runSQL(`
    CREATE POLICY "Users can view their own stats" ON public.daily_stats FOR SELECT USING (EXISTS (SELECT 1 FROM public.mt5_accounts WHERE id = daily_stats.account_id AND user_id = auth.uid()));
    CREATE POLICY "Admins can manage all stats" ON public.daily_stats FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
  `, 'Creating daily stats policies');

  // Step 6: Create functions
  await runSQL(`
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
  `, 'Creating handle_new_user function');

  await runSQL(`
    CREATE OR REPLACE FUNCTION public.update_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = now();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `, 'Creating update_updated_at function');

  // Step 7: Create triggers
  await runSQL(`
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
  `, 'Creating auth trigger');

  await runSQL(`
    CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
    CREATE TRIGGER update_mt5_accounts_updated_at BEFORE UPDATE ON public.mt5_accounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
    CREATE TRIGGER update_eas_updated_at BEFORE UPDATE ON public.eas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
  `, 'Creating update triggers');

  console.log('\n✅ Database setup complete!\n');
  console.log('Next steps:');
  console.log('1. Run: node scripts/create-first-admin.js');
  console.log('2. Login at http://localhost:3000/auth/login');
  console.log('3. Username: admin, Password: admin123\n');
}

setupDatabase().catch(console.error);
