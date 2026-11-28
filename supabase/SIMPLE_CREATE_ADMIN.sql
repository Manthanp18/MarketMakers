-- SIMPLE ADMIN USER CREATION
-- Change the values below, then run this entire script

-- ============================================
-- STEP 1: Create the auth user
-- ============================================
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@marketmakers.com',  -- CHANGE THIS
  crypt('Admin123!', gen_salt('bf')),  -- CHANGE THIS (your password)
  now(),
  '{"username": "admin", "full_name": "Admin User", "role": "admin"}'::jsonb,
  now(),
  now(),
  '',
  ''
)
ON CONFLICT (email) DO NOTHING;

-- ============================================
-- STEP 2: Verify and show the created user
-- ============================================
SELECT
  p.username,
  p.email,
  p.role,
  p.is_active,
  p.full_name,
  'User created successfully! Use username: ' || p.username || ' to log in' as message
FROM public.profiles p
WHERE p.email = 'admin@marketmakers.com'  -- CHANGE THIS to match above
   OR p.username = 'admin';
