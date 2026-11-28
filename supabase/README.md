# Supabase Setup Guide

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create an account
2. Click "New Project"
3. Fill in:
   - **Name**: Market Makers Platform
   - **Database Password**: (save this securely)
   - **Region**: Choose closest to your users
   - **Plan**: Pro (required for pg_cron and better performance)
     xFn7zMF1MpJx0Lh7

## 2. Get Your API Keys

1. Once your project is created, go to **Settings** → **API**
2. Copy these values to your `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZuaHRuZXNtdnhldm1lcmdyZGt5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4ODA1ODksImV4cCI6MjExMTQ1NjU4OX0.gOw6kwqEU__s2YubXqVqblYcol_MVF_t7lUrjrnx8U8
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZuaHRuZXNtdnhldm1lcmdyZGt5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTg4MDU4OSwiZXhwIjoyMTExNDU2NTg5fQ.yOZlq88ZXue8YO1flPdPYPGRb53JfSrHGP_xTcAzKlU
```

## 3. Run the Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Copy the entire contents of `schema.sql` and paste it
4. Click "Run" or press `Ctrl+Enter`

This will create all tables, indexes, RLS policies, and functions.

## 4. Enable pg_cron Extension

The schema includes pg_cron jobs for maintenance tasks. To enable them:

1. In the SQL Editor, run:

```sql
-- Update account statuses every 5 minutes
select cron.schedule(
  'update-account-statuses',
  '*/5 * * * *',
  'select public.update_account_status()'
);

-- Cleanup old snapshots daily at 2 AM
select cron.schedule(
  'cleanup-old-snapshots',
  '0 2 * * *',
  'delete from public.account_snapshots where snapshot_time < now() - interval ''30 days'''
);
```

## 5. Create Your First Admin User

After setting up auth (see Auth Setup below), you'll need to manually set your first user as admin:

```sql
-- Replace YOUR_USER_ID with the UUID from auth.users
update public.profiles
set role = 'admin'
where id = 'YOUR_USER_ID';
```

## 6. Set Up Storage Buckets (for EA images and backtest files)

1. Go to **Storage** in your Supabase dashboard
2. Create two buckets:

   - `ea-images` (public) - for EA product images
   - `ea-backtests` (public) - for backtest PDF/HTML files

3. Set bucket policies to allow public read access and admin-only uploads

## Schema Overview

### Core Tables

- **profiles**: User accounts and roles (admin/client)
- **mt5_accounts**: MT5 trading accounts linked to users
- **deals**: Raw trade data from MT5
- **account_snapshots**: Periodic account state (equity, balance, etc.)
- **daily_account_stats**: Pre-aggregated daily statistics for fast dashboard loading
- **eas**: Expert Advisor products for the store
- **ea_settings**: EA configuration per account
- **api_keys**: API keys for MT5 EA authentication

### Scalability Features

- **Indexes**: All foreign keys and common query patterns are indexed
- **Partitioning-ready**: Large tables (deals, snapshots) are ready for range partitioning when needed
- **Pre-aggregation**: Daily stats are pre-computed to avoid heavy queries on raw data
- **Retention policies**: Old snapshots are automatically deleted after 30 days
- **RLS policies**: Row-level security ensures users only see their own data

### Design for 1,000-5,000+ Accounts

The schema is optimized for high-scale operations:

- **1,000 accounts** × 5-minute updates = ~3 req/sec
- **5,000 accounts** × 5-minute updates = ~17 req/sec
- Pre-aggregated stats keep dashboard queries fast even with millions of deals
- Idempotent upserts prevent duplicate data on resend

## Next Steps

After running the schema, proceed to set up Supabase Auth in the Next.js app (see main README).
