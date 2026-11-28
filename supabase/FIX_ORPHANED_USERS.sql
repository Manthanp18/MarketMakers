-- FIX ORPHANED USERS
-- This finds auth.users that don't have profiles and creates them

-- Step 1: Find orphaned users (auth.users without profiles)
SELECT
  u.id,
  u.email,
  u.created_at,
  u.raw_user_meta_data->>'username' as username,
  u.raw_user_meta_data->>'full_name' as full_name,
  u.raw_user_meta_data->>'role' as role
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- Step 2: Create profiles for orphaned users
INSERT INTO public.profiles (id, username, email, full_name, role, is_active)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'username', SPLIT_PART(u.email, '@', 1)) as username,
  u.email,
  COALESCE(u.raw_user_meta_data->>'full_name', '') as full_name,
  COALESCE(u.raw_user_meta_data->>'role', 'client') as role,
  true as is_active
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Step 3: Verify - this should return no rows now
SELECT
  u.id,
  u.email,
  u.created_at,
  u.raw_user_meta_data->>'username' as username
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- Step 4: Show all users with profiles
SELECT
  p.username,
  p.email,
  p.role,
  p.is_active,
  p.created_at
FROM public.profiles p
ORDER BY p.created_at DESC;
