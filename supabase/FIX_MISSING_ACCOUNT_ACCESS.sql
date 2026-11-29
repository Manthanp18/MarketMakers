-- Fix missing account_access entries for existing accounts
-- Run this in Supabase SQL Editor

-- Step 1: Check current state
SELECT 
  'Accounts without access entries' as status,
  COUNT(*) as count
FROM public.mt5_accounts a
LEFT JOIN public.account_access aa ON aa.account_id = a.id
WHERE aa.account_id IS NULL;

-- Step 2: Create missing account_access entries
INSERT INTO public.account_access (account_id, user_id, granted_by)
SELECT 
  a.id as account_id,
  COALESCE(a.owner_id, a.user_id) as user_id,
  COALESCE(a.owner_id, a.user_id) as granted_by
FROM public.mt5_accounts a
LEFT JOIN public.account_access aa ON aa.account_id = a.id
WHERE aa.account_id IS NULL  -- Only insert if no access entry exists
  AND COALESCE(a.owner_id, a.user_id) IS NOT NULL  -- Only if we have a valid user
ON CONFLICT (account_id, user_id) DO NOTHING;

-- Step 3: Verify the fix
SELECT 
  'Fixed - Accounts now have access' as status,
  COUNT(*) as count
FROM public.account_access;

-- Step 4: Show all trading accounts (should work now)
SELECT * FROM public.get_all_trading_accounts();

-- Step 5: Show users with account counts
SELECT 
  username,
  full_name,
  role,
  account_count
FROM public.get_all_users();
