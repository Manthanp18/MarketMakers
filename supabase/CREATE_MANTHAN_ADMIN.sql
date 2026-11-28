-- CREATE ADMIN USER WITH USERNAME: manthan
-- Change the password below if needed

-- ============================================
-- STEP 1: Delete existing user (if any)
-- ============================================

DELETE FROM public.profiles
WHERE username = 'manthan' OR email = 'manthan@marketmakers.com';

DELETE FROM auth.users
WHERE email = 'manthan@marketmakers.com';

-- ============================================
-- STEP 2: Create admin user with username 'manthan'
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
  'manthan@marketmakers.com',
  crypt('Manthan123!', gen_salt('bf')),  -- CHANGE THIS PASSWORD IF YOU WANT
  now(),
  '{"username": "manthan", "full_name": "Manthan", "role": "admin"}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  ''
);

-- Get the user ID and create profile
DO $$
DECLARE
  user_id uuid;
BEGIN
  SELECT id INTO user_id FROM auth.users WHERE email = 'manthan@marketmakers.com';

  INSERT INTO public.profiles (id, username, email, full_name, role, is_active)
  VALUES (
    user_id,
    'manthan',
    'manthan@marketmakers.com',
    'Manthan',
    'admin',
    true
  );
END $$;

-- ============================================
-- STEP 3: Verify
-- ============================================

SELECT
  'SUCCESS!' as status,
  p.username,
  p.email,
  p.role,
  p.is_active,
  'Login with username: manthan, password: Manthan123!' as instructions
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.username = 'manthan';
