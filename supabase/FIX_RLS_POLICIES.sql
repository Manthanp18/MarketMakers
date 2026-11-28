-- FIX RLS INFINITE RECURSION
-- This fixes the infinite recursion issue in profiles RLS policies
-- and adds a secure function for login lookups

-- =====================================================
-- STEP 1: Drop existing problematic policies
-- =====================================================

DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update profiles" ON public.profiles;

-- =====================================================
-- STEP 2: Create helper function (no recursion)
-- =====================================================

-- Function to check if current user is admin (uses direct join, no recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'admin'
    AND is_active = true
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Function for login: lookup user by username (bypasses RLS)
CREATE OR REPLACE FUNCTION public.get_user_for_login(p_username text)
RETURNS TABLE (
  email text,
  role text,
  is_active boolean
) AS $$
BEGIN
  RETURN QUERY
  SELECT p.email, p.role, p.is_active
  FROM public.profiles p
  WHERE p.username = p_username
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 3: Create new RLS policies (fixed)
-- =====================================================

-- Allow users to view their own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Allow authenticated users to view all profiles if they are admin
-- Use the helper function to avoid recursion
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

-- Allow admins to insert new profiles
CREATE POLICY "Admins can insert profiles"
  ON public.profiles
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

-- Allow admins to update any profile
CREATE POLICY "Admins can update profiles"
  ON public.profiles
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- =====================================================
-- STEP 4: Verify
-- =====================================================

-- Test the login lookup function
SELECT * FROM public.get_user_for_login('manthan');

-- Should show your user details
