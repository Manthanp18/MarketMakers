-- TEST SERVICE ROLE ACCESS
-- This verifies that the service role can access all profiles

-- Count all users in auth.users
SELECT COUNT(*) as auth_users_count FROM auth.users;

-- Count all profiles
SELECT COUNT(*) as profiles_count FROM public.profiles;

-- Show all profiles (should show ALL users regardless of RLS)
SELECT
  id,
  username,
  email,
  role,
  is_active,
  created_at
FROM public.profiles
ORDER BY created_at DESC;
