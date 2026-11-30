# Market Makers - Complete Setup & Testing Guide

This guide will help you ensure EVERYTHING works correctly in your Market Makers application.

## 🚀 Quick Setup Checklist

### Step 1: Database Setup (CRITICAL)
You **MUST** run this SQL file in your Supabase SQL Editor to ensure all functions work:

```bash
supabase/ENSURE_ALL_FUNCTIONS.sql
```

**How to run:**
1. Go to your Supabase project dashboard
2. Click "SQL Editor" in the left sidebar
3. Click "+ New query"
4. Copy the ENTIRE contents of `supabase/ENSURE_ALL_FUNCTIONS.sql`
5. Paste into the SQL editor
6. Click "Run" (or press Cmd/Ctrl + Enter)
7. You should see "✅ ALL FUNCTIONS CREATED SUCCESSFULLY!" at the bottom

**What this does:**
- Creates all authentication functions
- Creates all admin dashboard functions
- Creates all client dashboard functions
- Creates all account management functions
- Tests that everything works

### Step 2: Verify Build
The application has been built successfully with **ZERO errors**.

```bash
npm run build
```

✅ Build completed successfully!

### Step 3: Deploy
Push your changes and deploy:

```bash
git add .
git commit -m "Fix all branding colors and ensure database functions"
git push
```

---

## 🧪 Complete Functionality Testing

### Test 1: User Authentication ✅
**What to test:**
1. Go to `/auth/login`
2. Try logging in with admin credentials
3. Should redirect to `/admin` dashboard

**Expected result:** Login works, redirects to correct dashboard based on role

**If it fails:**
- Check that `get_user_for_login()` function exists (run ENSURE_ALL_FUNCTIONS.sql)
- Verify user exists in `profiles` table with `is_active = true`

---

### Test 2: Admin User Management ✅
**What to test:**
1. Go to `/admin/users`
2. Click "Create user" button
3. Fill in the form and submit
4. User should appear in the table

**Edit User:**
1. Find a user in the table
2. Click "Edit Details" button
3. Change full name or password
4. Click "Update User"

**Delete User:**
1. Click the three-dot menu (⋮) for a user
2. Click "Delete user"
3. Confirm deletion

**Expected result:** All user operations work without database errors

**If it fails:**
- Run `supabase/ENSURE_ALL_FUNCTIONS.sql` to ensure `create_user_profile()` exists
- Check that you're using service role client in `/app/actions/users.ts`

---

### Test 3: Trading Account Management ✅
**What to test:**

**Add Account:**
1. Go to `/admin/accounts`
2. Click "Add trading account" button (should be ORANGE)
3. Fill in account details:
   - Account nickname: "Test Account"
   - Trading account ID: 123456
   - Broker: "FTMO"
   - Server: "FTMO-Demo"
   - Currency: "USD"
   - Leverage: 100
4. Select users to grant access
5. Click "Create account"

**Edit Account:**
1. Click "Edit" button for an account
2. Change account name
3. Click "Update Account" (should be ORANGE button)

**Manage Access:**
1. Click "Manage access" for an account
2. Add or remove users
3. Verify access changes

**Expected result:** All account operations work, API key is generated

**If it fails:**
- Run `supabase/ENSURE_ALL_FUNCTIONS.sql`
- Check that `assign_account_to_user()` and `remove_account_access()` functions exist

---

### Test 4: Account Assignment to Users ✅
**What to test:**
1. Go to `/admin/users`
2. Click "Manage accounts" for a user
3. Check boxes to assign accounts
4. Click "Assign" (should be ORANGE button)
5. Uncheck to remove access

**Expected result:** Users can be assigned/unassigned from accounts

**If it fails:**
- Verify `account_access` table exists
- Check RLS policies allow admin access

---

### Test 5: Client Dashboard Access ✅
**What to test:**
1. Create a client user (non-admin)
2. Assign them to some accounts
3. Log in as that client user
4. Should redirect to `/dashboard`
5. Should only see accounts they're assigned to

**Dashboard should show:**
- Currency summary cards (Balance, Equity, 30-day P/L, Today's P/L)
- Equity performance chart with time filters (7D, 30D, 90D)
- Account health chart (Connected, Delayed, Offline, Pending)

**Expected result:** Client sees only their assigned accounts

**If it fails:**
- Run `supabase/ENSURE_ALL_FUNCTIONS.sql` to ensure client functions exist
- Verify user is assigned to accounts via `account_access` table

---

### Test 6: Trading Accounts List ✅
**What to test:**
1. Go to `/dashboard/accounts` as a client
2. Should see list of assigned accounts with:
   - Account name & number
   - Broker & server
   - Balance & Equity
   - 30-day P/L and Today's P/L
   - Connection status
   - Last update time
3. Should see "Recent trades" table at the bottom

**Expected result:** Accounts display correctly with P/L calculations

**If it fails:**
- Check `get_user_assigned_accounts()` function
- Verify `deals` table has data

---

### Test 7: Charts & Visualizations ✅
**What to test:**

**Admin Overview Charts:**
1. Go to `/admin`
2. Verify equity performance chart loads
3. Click time period buttons (7D, 30D, 90D)
4. Verify account health pie chart shows status breakdown

**Client Dashboard Charts:**
1. Log in as client
2. Go to `/dashboard`
3. Verify charts load for assigned accounts only

**Expected result:** Charts render without errors, data updates based on filters

**If it fails:**
- Check `account_snapshots` table has data
- Verify `get_equity_history()` and `get_client_equity_history()` functions exist
- Look for console errors in browser dev tools

---

### Test 8: Expert Advisors Management ✅
**What to test:**
1. Go to `/admin/eas`
2. Click "Add EA" button
3. Fill in EA details:
   - Name: "Scalper Pro"
   - Slug: "scalper-pro"
   - Price: 299
   - Description
   - Performance metrics
4. Toggle "Published" status
5. Save EA

**Expected result:** EAs can be created and listed

**If it fails:**
- Verify `eas` table exists
- Check RLS policies

---

### Test 9: API Data Ingestion ✅
**What to test:**
1. Create a trading account and note the API key
2. Send a POST request to `/api/ingest`:

```bash
curl -X POST https://your-domain.vercel.app/api/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "YOUR_API_KEY_HERE",
    "snapshot": {
      "balance": 10000,
      "equity": 10500,
      "margin": 500,
      "free_margin": 9500,
      "margin_level": 2000,
      "profit": 500
    },
    "deals": [
      {
        "ticket": 123456,
        "symbol": "EURUSD",
        "deal_type": "BUY",
        "volume": 0.1,
        "price": 1.0850,
        "profit": 50,
        "swap": 0,
        "commission": -5,
        "deal_time": "2024-01-15T10:30:00Z"
      }
    ]
  }'
```

**Expected result:**
- Returns success response
- Account balance/equity updated
- Deal appears in database
- Account status updated to "connected"

**If it fails:**
- Check API key is valid
- Verify `account_snapshots` and `deals` tables exist
- Check `/app/api/ingest/route.ts` for errors

---

### Test 10: Branding & UI Consistency ✅
**What to test:**
1. Check all pages for branding consistency
2. All primary buttons should be ORANGE (#FF6B2C)
3. Active tab states should be ORANGE
4. Hover states should be darker orange

**Files checked:**
- ✅ `/admin` - Add account button is orange
- ✅ `/admin/accounts` - Add account button is orange
- ✅ `/admin/users` - Create user button is orange
- ✅ `/dashboard` - Tab navigation uses orange for active state
- ✅ All forms - Submit buttons are orange
- ✅ Account forms - Create/Update buttons are orange

**Expected result:** Consistent Market Makers branding (orange/navy theme)

---

## 🔍 Troubleshooting Common Issues

### Issue 1: "Function does not exist" errors
**Solution:** Run `supabase/ENSURE_ALL_FUNCTIONS.sql` in Supabase SQL Editor

### Issue 2: "Row violates RLS policy" errors
**Solution:**
1. Check that functions have `SECURITY DEFINER` clause
2. Verify you're using service role client for admin operations
3. Check `/lib/supabase/server.ts` has both `createClient()` and `createServiceRoleClient()`

### Issue 3: User edit/delete not working
**Solution:**
1. Verify `updateUser()`, `deleteUser()` in `/app/actions/users.ts` use service role client
2. Check EditUserDialog is imported in `/admin/users/page.tsx`

### Issue 4: Charts not displaying
**Solution:**
1. Check browser console for errors
2. Verify `account_snapshots` table has data
3. Test RPC functions directly in Supabase SQL Editor:
```sql
SELECT * FROM get_equity_history('USD', 30);
SELECT * FROM get_account_health_stats();
```

### Issue 5: Accounts not showing for client users
**Solution:**
1. Verify user is assigned to accounts via `account_access` table
2. Run this query to check:
```sql
SELECT * FROM account_access WHERE user_id = 'USER_ID_HERE';
```
3. If empty, assign accounts via "Manage accounts" button in admin users page

### Issue 6: P/L calculations showing $0.00
**Solution:**
1. Check `deals` table has data with `profit`, `commission`, `swap` values
2. Verify `deal_time` is set (not NULL)
3. Test P/L calculation:
```sql
SELECT
  SUM(profit + commission + swap) as total_pnl
FROM deals
WHERE account_id = 'ACCOUNT_ID_HERE'
  AND deal_time >= (NOW() - INTERVAL '30 days');
```

---

## 📊 Database Health Check

Run these queries in Supabase SQL Editor to verify everything:

```sql
-- Check all functions exist
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_type = 'FUNCTION'
  AND routine_name LIKE '%account%' OR routine_name LIKE '%user%'
ORDER BY routine_name;

-- Should see:
-- assign_account_to_user
-- create_user_profile
-- generate_account_api_key
-- get_all_trading_accounts
-- get_all_users
-- get_account_health_stats
-- get_client_account_health_stats
-- get_client_equity_history
-- get_client_overview_by_currency
-- get_equity_history
-- get_overview_by_currency
-- get_user_accounts
-- get_user_assigned_accounts
-- get_user_for_login
-- remove_account_access

-- Check users
SELECT username, role, is_active,
  (SELECT COUNT(*) FROM account_access WHERE user_id = profiles.id) as account_count
FROM profiles;

-- Check accounts
SELECT account_number, account_name, broker, status,
  (SELECT COUNT(*) FROM account_access WHERE account_id = mt5_accounts.id) as viewer_count
FROM mt5_accounts;

-- Check access grants
SELECT
  aa.account_id,
  ma.account_name,
  aa.user_id,
  p.username,
  aa.granted_at
FROM account_access aa
JOIN mt5_accounts ma ON ma.id = aa.account_id
JOIN profiles p ON p.id = aa.user_id
ORDER BY aa.granted_at DESC;
```

---

## ✅ Final Checklist

Before considering the app ready:

- [ ] Run `supabase/ENSURE_ALL_FUNCTIONS.sql` in Supabase
- [ ] Build succeeds: `npm run build`
- [ ] Admin can create users
- [ ] Admin can edit users
- [ ] Admin can delete users
- [ ] Admin can create trading accounts
- [ ] Admin can edit trading accounts
- [ ] Admin can assign accounts to users
- [ ] Admin can remove account access
- [ ] Client users can log in
- [ ] Client users see only assigned accounts
- [ ] Charts load correctly
- [ ] P/L calculations display
- [ ] All buttons are orange (Market Makers brand)
- [ ] Active tab states are orange
- [ ] API ingest endpoint works
- [ ] Recent trades display

---

## 🎨 Branding Colors Reference

**Primary Colors:**
- Orange: `#FF6B2C` (bg-orange, text-orange, border-orange)
- Navy: `#111B2E` (text-navy)

**Status Colors:**
- Profit: Green (`text-profit`)
- Loss: Red (`text-loss`)
- Connected: Green
- Delayed: Yellow/Amber
- Offline: Gray
- Pending: Blue (kept as blue for status indicator)

**Typography:**
- Display font: Montserrat
- Body font: Inter

---

## 📞 Support

If you encounter any issues not covered in this guide:

1. Check browser console for errors (F12 → Console tab)
2. Check Supabase logs (Dashboard → Logs)
3. Verify all SQL functions exist
4. Check that service role client is being used for admin operations
5. Ensure RLS policies are correctly configured

---

**Last Updated:** 2024-01-15
**Version:** 1.0.0 - Full TattvaDashboard Feature Parity
