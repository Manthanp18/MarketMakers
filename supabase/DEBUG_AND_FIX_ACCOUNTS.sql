-- Debug and fix missing trading accounts issue
-- Run this in Supabase SQL Editor

-- Step 1: Check if accounts exist in mt5_accounts table
SELECT 
  id, 
  account_number, 
  account_name, 
  broker,
  owner_id,
  user_id,
  created_at
FROM public.mt5_accounts
ORDER BY created_at DESC;

-- Step 2: Check account_access table
SELECT 
  aa.id,
  aa.account_id,
  aa.user_id,
  a.account_number,
  a.account_name,
  p.username
FROM public.account_access aa
LEFT JOIN public.mt5_accounts a ON a.id = aa.account_id
LEFT JOIN public.profiles p ON p.id = aa.user_id;

-- Step 3: Check if we have orphaned accounts (accounts without access entries)
SELECT 
  a.id,
  a.account_number,
  a.account_name,
  a.owner_id,
  a.user_id,
  CASE 
    WHEN aa.account_id IS NULL THEN 'NO ACCESS ENTRY'
    ELSE 'HAS ACCESS'
  END as access_status
FROM public.mt5_accounts a
LEFT JOIN public.account_access aa ON aa.account_id = a.id;

-- Step 4: FIX - Create account_access entries for accounts that don't have them
-- This will grant access to accounts based on their owner_id or user_id
INSERT INTO public.account_access (account_id, user_id, granted_by, granted_at)
SELECT 
  a.id as account_id,
  COALESCE(a.owner_id, a.user_id) as user_id,
  COALESCE(a.owner_id, a.user_id) as granted_by,
  NOW() as granted_at
FROM public.mt5_accounts a
LEFT JOIN public.account_access aa ON aa.account_id = a.id
WHERE aa.account_id IS NULL  -- Only insert if no access entry exists
  AND COALESCE(a.owner_id, a.user_id) IS NOT NULL  -- Only if we have a valid user
ON CONFLICT (account_id, user_id) DO NOTHING;

-- Step 5: Verify the fix worked
SELECT * FROM public.get_all_trading_accounts();

-- Step 6: Check users with their account counts
SELECT * FROM public.get_all_users();
