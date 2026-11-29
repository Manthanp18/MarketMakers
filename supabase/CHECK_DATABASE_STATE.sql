-- Check database state step by step
-- Run each query separately to see what's happening

-- Query 1: Check if any accounts exist at all
SELECT 
  id, 
  account_number, 
  account_name, 
  broker,
  owner_id,
  user_id,
  status
FROM public.mt5_accounts;

-- Query 2: Check if account_access table has any entries
SELECT 
  aa.id,
  aa.account_id,
  aa.user_id,
  aa.granted_by,
  aa.created_at
FROM public.account_access aa;

-- Query 3: Check profiles/users
SELECT 
  id,
  username,
  full_name,
  email,
  role
FROM public.profiles;

-- Query 4: Try to get accounts with the function
SELECT * FROM public.get_all_trading_accounts();

-- Query 5: If Query 1 shows accounts but Query 4 doesn't, run this fix
-- (Only run if you see accounts in Query 1 but not Query 4)
INSERT INTO public.account_access (account_id, user_id, granted_by)
SELECT 
  a.id,
  COALESCE(a.owner_id, a.user_id),
  COALESCE(a.owner_id, a.user_id)
FROM public.mt5_accounts a
WHERE NOT EXISTS (
  SELECT 1 FROM public.account_access aa 
  WHERE aa.account_id = a.id
)
AND COALESCE(a.owner_id, a.user_id) IS NOT NULL;
