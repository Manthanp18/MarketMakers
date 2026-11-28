-- CLEAN ADMIN USER CREATION
-- This deletes any existing admin user and creates a fresh one
--
-- IMPORTANT: Change the password on line 32!

-- ============================================
-- STEP 1: Delete existing admin user (if any)
-- ============================================

-- Delete from profiles first
DELETE FROM public.profiles
WHERE username = 'admin' OR email = 'admin@marketmakers.com';

-- Delete from auth.users
DELETE FROM auth.users
WHERE email = 'admin@marketmakers.com';

-- ============================================
-- STEP 2: Create fresh admin user
-- ============================================

-- Create auth user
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
  recovery_token,
  email_change_token_current,
  email_change_token_new
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@marketmakers.com',
  crypt('Admin123!', gen_salt('bf')),  -- CHANGE THIS PASSWORD!
  now(),
  '{"username": "admin", "full_name": "Admin User", "role": "admin"}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  ''
);

-- Get the user ID we just created
DO $$
DECLARE
  admin_id uuid;
BEGIN
  -- Get the ID
  SELECT id INTO admin_id FROM auth.users WHERE email = 'admin@marketmakers.com';

  -- Create profile manually (don't rely on trigger)
  INSERT INTO public.profiles (id, username, email, full_name, role, is_active)
  VALUES (
    admin_id,
    'admin',
    'admin@marketmakers.com',
    'Admin User',
    'admin',
    true
  );
END $$;

-- ============================================
-- STEP 3: Verify creation
-- ============================================

SELECT
  'SUCCESS!' as status,
  p.username,
  p.email,
  p.role,
  p.is_active,
  u.email_confirmed_at IS NOT NULL as email_confirmed,
  'Login with username: admin and your password' as instructions
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.username = 'admin';
