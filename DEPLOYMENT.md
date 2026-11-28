# Market Makers Platform - Deployment Guide

## 🎉 Complete Deployment Checklist

This guide walks you through deploying the entire Market Makers platform from scratch.

---

## Phase 1: Supabase Setup (Database & Auth)

### 1.1 Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click **New Project**
3. Fill in:
   - **Name**: Market Makers Platform
   - **Database Password**: (save securely!)
   - **Region**: Choose closest to your users
   - **Plan**: Pro (required for pg_cron)

4. Wait for the project to be created (~2 minutes)

### 1.2 Run Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy ALL content from `supabase/schema.sql`
4. Paste and click **Run** (or Ctrl+Enter)
5. Verify success (should see "Success. No rows returned")

### 1.3 Run Aggregation Functions

1. In SQL Editor, click **New Query**
2. Copy ALL content from `supabase/aggregation.sql`
3. Paste and click **Run**
4. Verify success

### 1.4 Schedule Cron Jobs

In SQL Editor, run these commands separately:

```sql
-- Daily aggregation at 00:30 UTC
select cron.schedule(
  'daily-aggregation',
  '30 0 * * *',
  'select public.aggregate_yesterday()'
);

-- Account status updates every 5 minutes
select cron.schedule(
  'update-account-statuses',
  '*/5 * * * *',
  'select public.update_account_status()'
);

-- Cleanup old snapshots daily at 02:00 UTC
select cron.schedule(
  'cleanup-old-snapshots',
  '0 2 * * *',
  'select public.cleanup_old_snapshots()'
);
```

Verify cron jobs:
```sql
select * from cron.job;
```

### 1.5 Set Up Storage Buckets

1. Go to **Storage** in Supabase dashboard
2. Create two buckets:

#### ea-images (public)
- Name: `ea-images`
- Public bucket: **Yes**
- File size limit: 5 MB
- Allowed MIME types: `image/*`

#### ea-backtests (public)
- Name: `ea-backtests`
- Public bucket: **Yes**
- File size limit: 50 MB
- Allowed MIME types: `application/pdf`, `text/html`

### 1.6 Get API Keys

1. Go to **Settings** → **API**
2. Copy these values:
   - **Project URL**: `https://xxx.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIsInR...`
   - **service_role key**: `eyJhbGciOiJIUzI1NiIsInR...` (keep secret!)

---

## Phase 2: Vercel Deployment (Next.js App)

### 2.1 Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit - Market Makers platform"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/market-makers.git
git push -u origin main
```

### 2.2 Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **Add New** → **Project**
3. Import your GitHub repository
4. Configure project:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`

5. Add environment variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://fnhtnesmvxevmergrdky.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

6. Click **Deploy**
7. Wait for deployment (~2 minutes)

### 2.3 Configure Custom Domains

In Vercel project settings → **Domains**:

Add these domains:
1. `marketmakers.com`
2. `www.marketmakers.com`
3. `dashboard.marketmakers.com`
4. `admin.marketmakers.com`

For each domain:
1. Click **Add**
2. Enter domain name
3. Follow DNS configuration instructions from Vercel
4. Wait for verification (can take up to 48 hours)

**DNS Records** (add these in your domain registrar):

| Type  | Name       | Value                |
|-------|------------|----------------------|
| A     | @          | 76.76.21.21         |
| CNAME | www        | cname.vercel-dns.com |
| CNAME | dashboard  | cname.vercel-dns.com |
| CNAME | admin      | cname.vercel-dns.com |

---

## Phase 3: Initial Setup & Testing

### 3.1 Create Your First Admin User

1. Go to your deployed site (or localhost:3000)
2. Click **Sign In** → **Sign up**
3. Create an account with your email
4. Go to Supabase dashboard → **SQL Editor**
5. Run this query (replace with your email):

```sql
update public.profiles
set role = 'admin'
where email = 'your@email.com';
```

### 3.2 Access Admin Panel

1. Go to `https://admin.marketmakers.com` (or `localhost:3000/admin`)
2. You should now have admin access
3. Verify you can see:
   - Overview dashboard
   - Users list
   - MT5 Accounts (empty)
   - Expert Advisors (empty)

### 3.3 Create Your First EA Product

1. In admin panel, go to **Expert Advisors**
2. Click **Add EA**
3. Fill in:
   - Name: "Test EA"
   - Slug: "test-ea"
   - Description: "Testing the platform"
   - Price: 99.99
   - Manual Total Profit: 10000
   - Win Rate: 65
   - Total Trades: 500
4. Click **Create EA**

### 3.4 Publish the EA

1. Go back to **Expert Advisors**
2. Click **Edit** on your test EA
3. Change `is_published` to `true` in the database:

```sql
update public.eas
set is_published = true
where slug = 'test-ea';
```

4. Go to your public site (`https://marketmakers.com`)
5. Scroll to **Expert Advisors** section
6. You should see your EA listed!

### 3.5 Generate an API Key

In Supabase SQL Editor:

```sql
-- Generate a test API key
insert into public.api_keys (key_hash, name, user_id, is_active)
values (
  encode(digest('mm_test_key_12345', 'sha256'), 'hex'),
  'Test Key',
  (select id from public.profiles where email = 'your@email.com'),
  true
);
```

**Note**: The actual API key is `mm_test_key_12345` (store securely!)

For production, use the admin panel API key generator (coming soon) or generate random keys:
```bash
# Generate a random API key
echo "mm_$(openssl rand -hex 32)"
```

---

## Phase 4: MT5 Integration

### 4.1 Compile the Monitoring EA

1. Open MetaTrader 5
2. Open MetaEditor (F4)
3. File → Open → Select `mt5-ea/MarketMakersMonitor.mq5`
4. Click Compile (F7)
5. Verify success (0 errors)

### 4.2 Enable WebRequest

1. Tools → Options → Expert Advisors
2. Check "Allow WebRequest for listed URL"
3. Add: `https://your-domain.vercel.app`
4. Click OK

### 4.3 Attach EA to Chart

1. Open any chart (EURUSD M15, for example)
2. Navigator → Expert Advisors → MarketMakersMonitor
3. Drag onto the chart
4. Configure:
   - API_KEY: `mm_test_key_12345` (or your generated key)
   - API_URL: `https://your-domain.vercel.app/api/ingest`
   - UPDATE_INTERVAL: `300`
5. Click OK
6. Enable AutoTrading (Ctrl+E)

### 4.4 Verify Data Flow

**Check MT5 Experts Tab:**
```
Market Makers Monitor EA initialized
Sending data to API...
Data sent successfully
Response: {"success":true,"account_id":"...","timestamp":"..."}
```

**Check Supabase Database:**
```sql
-- Check if account was created
select * from public.mt5_accounts;

-- Check snapshots
select * from public.account_snapshots order by snapshot_time desc limit 10;
```

**Check Client Dashboard:**
1. Go to `https://dashboard.marketmakers.com`
2. Sign in with your account
3. You should see your MT5 account listed
4. Status should be "connected"
5. Equity and balance should match MT5

---

## Phase 5: Monitoring & Maintenance

### 5.1 Monitor Cron Jobs

```sql
-- View all scheduled jobs
select * from cron.job;

-- View job run history
select * from cron.job_run_details
order by start_time desc
limit 20;
```

### 5.2 Manual Aggregation (if needed)

```sql
-- Aggregate a specific date
select public.aggregate_daily_stats('2024-01-15');

-- Aggregate a date range
select public.aggregate_date_range('2024-01-01', '2024-01-31');
```

### 5.3 Check System Health

```sql
-- Count accounts by status
select status, count(*) from public.mt5_accounts group by status;

-- Recent snapshots
select count(*) from public.account_snapshots
where snapshot_time > now() - interval '1 hour';

-- Recent deals
select count(*) from public.deals
where created_at > now() - interval '1 day';
```

### 5.4 Database Backups

Supabase Pro includes automatic daily backups. To create manual backup:

1. Go to Supabase dashboard → **Database** → **Backups**
2. Click **Create Backup**
3. Wait for completion
4. Download if needed

---

## Phase 6: Optional Enhancements

### 6.1 Telegram Bot Setup

1. Create a Telegram bot with @BotFather
2. Get bot token and chat ID
3. Add to Vercel environment variables:
```env
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
TELEGRAM_CHAT_ID=your-chat-id
```

4. Create notification function in Supabase:
```sql
-- Add Telegram notification logic (requires webhook setup)
```

### 6.2 Email Notifications (Future)

Consider using:
- Resend.com
- SendGrid
- AWS SES

### 6.3 Analytics Integration

- Google Analytics
- Plausible
- Vercel Analytics

---

## Troubleshooting

### Build Fails on Vercel

```bash
# Locally test the build
npm run build

# Check for TypeScript errors
npx tsc --noEmit

# Check for missing environment variables
```

### API Ingestion Not Working

1. Check Vercel logs (Vercel dashboard → Logs)
2. Verify API key hash matches:
```sql
select encode(digest('mm_your_key_here', 'sha256'), 'hex');
-- Compare with key_hash in api_keys table
```

3. Check rate limits:
```sql
select * from public.api_keys where last_used_at > now() - interval '1 hour';
```

### RLS Policies Blocking Access

Temporarily disable RLS for debugging (DON'T do this in production):
```sql
alter table public.mt5_accounts disable row level security;
```

Re-enable after fixing:
```sql
alter table public.mt5_accounts enable row level security;
```

---

## Production Checklist

- [ ] Supabase project created (Pro plan)
- [ ] Database schema deployed
- [ ] Aggregation functions deployed
- [ ] Cron jobs scheduled
- [ ] Storage buckets created
- [ ] GitHub repository created
- [ ] Vercel project deployed
- [ ] Environment variables configured
- [ ] Custom domains configured
- [ ] DNS records updated
- [ ] Admin user created
- [ ] At least one EA product created
- [ ] API key generated
- [ ] MT5 Monitoring EA installed
- [ ] Data flowing to dashboard
- [ ] Daily aggregation working
- [ ] Backups configured

---

## Support

For issues during deployment:
1. Check Vercel deployment logs
2. Check Supabase database logs
3. Check MT5 Experts tab
4. Email: support@marketmakers.com

## Success!

If you've completed all steps, you now have:

✅ Public EA store at `https://marketmakers.com`
✅ Client dashboard at `https://dashboard.marketmakers.com`
✅ Admin panel at `https://admin.marketmakers.com`
✅ MT5 data ingestion working
✅ Automated daily aggregations
✅ Scalable infrastructure for 1,000-5,000+ accounts

🎉 **Congratulations! Your Market Makers platform is live!**
