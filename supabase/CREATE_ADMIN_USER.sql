-- CREATE ADMIN USER
-- This creates an admin user that you can log in with using username-based auth
--
-- CHANGE THESE VALUES:
-- Username: admin
-- Password: Admin123!
-- Email: admin@marketmakers.com
--
-- After running this, you can log in with:
-- Username: admin
-- Password: Admin123!

DO $$
DECLARE
  new_user_id uuid;
  user_email text := 'admin@marketmakers.com';  -- CHANGE THIS
  user_password text := 'Admin123!';             -- CHANGE THIS
  user_username text := 'admin';                 -- CHANGE THIS
  user_full_name text := 'Admin User';           -- CHANGE THIS
BEGIN
  -- First, check if user already exists
  IF EXISTS (SELECT 1 FROM auth.users WHERE email = user_email) THEN
    RAISE NOTICE 'User with email % already exists. Skipping creation.', user_email;

    -- Get the existing user's ID
    SELECT id INTO new_user_id FROM auth.users WHERE email = user_email;

    -- Update their profile to ensure username and role are correct
    UPDATE public.profiles
    SET
      username = user_username,
      role = 'admin',
      full_name = user_full_name,
      is_active = true
    WHERE id = new_user_id;

    -- Update auth metadata
    UPDATE auth.users
    SET raw_user_meta_data = jsonb_build_object(
      'username', user_username,
      'full_name', user_full_name,
      'role', 'admin'
    )
    WHERE id = new_user_id;

    RAISE NOTICE 'Updated existing user to admin with username: %', user_username;
  ELSE
    -- Create new user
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
      user_email,
      crypt(user_password, gen_salt('bf')),
      now(),
      jsonb_build_object(
        'username', user_username,
        'full_name', user_full_name,
        'role', 'admin'
      ),
      now(),
      now(),
      '',
      ''
    ) RETURNING id INTO new_user_id;

    RAISE NOTICE 'Created new user with ID: %', new_user_id;

    -- The trigger should create the profile, but let's ensure it exists
    -- and has the correct data
    INSERT INTO public.profiles (id, username, email, full_name, role, is_active)
    VALUES (
      new_user_id,
      user_username,
      user_email,
      user_full_name,
      'admin',
      true
    )
    ON CONFLICT (id) DO UPDATE SET
      username = EXCLUDED.username,
      role = EXCLUDED.role,
      full_name = EXCLUDED.full_name,
      is_active = EXCLUDED.is_active;

    RAISE NOTICE 'Admin user created successfully!';
    RAISE NOTICE 'Username: %', user_username;
    RAISE NOTICE 'Email: %', user_email;
    RAISE NOTICE 'You can now log in with username: % and your password', user_username;
  END IF;
END $$;

-- Verify the user was created
SELECT
  p.username,
  p.email,
  p.role,
  p.is_active,
  u.email_confirmed_at IS NOT NULL as email_confirmed
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.username = 'admin';  -- CHANGE THIS if you changed the username above
