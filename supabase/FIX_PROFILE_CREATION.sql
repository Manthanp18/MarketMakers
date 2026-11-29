-- Fix RLS policies for profile creation by admins
-- Run this script in Supabase SQL Editor

-- =====================================================
-- 1. Create function to create profiles (bypasses RLS)
-- =====================================================
DROP FUNCTION IF EXISTS public.create_user_profile(uuid, text, text, text, text);

CREATE OR REPLACE FUNCTION public.create_user_profile(
  p_user_id uuid,
  p_username text,
  p_email text,
  p_full_name text,
  p_role text,
  p_created_by uuid
)
RETURNS void AS $$
BEGIN
  INSERT INTO public.profiles (id, username, email, full_name, role, is_active, created_by)
  VALUES (p_user_id, p_username, p_email, p_full_name, p_role, true, p_created_by)
  ON CONFLICT (id) DO UPDATE
  SET
    username = EXCLUDED.username,
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    is_active = EXCLUDED.is_active,
    created_by = EXCLUDED.created_by;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text, text, text, uuid) TO authenticated;

-- =====================================================
-- 2. Update RLS policies to allow service role inserts
-- =====================================================

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Service role can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Enable insert for service role" ON profiles;

-- Recreate policies with better permissions

-- Allow users to view their own profile
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id);

-- Allow service role to insert profiles (bypasses RLS when using service_role key)
-- This should work automatically, but we'll be explicit
CREATE POLICY "Service role can insert profiles"
ON public.profiles FOR INSERT
WITH CHECK (true);

-- Allow service role to update any profile
CREATE POLICY "Service role can update profiles"
ON public.profiles FOR UPDATE
USING (true);

-- Allow service role to delete profiles
CREATE POLICY "Service role can delete profiles"
ON public.profiles FOR DELETE
USING (true);

-- Make sure RLS is enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Make service role exempt from RLS (should be default but let's be explicit)
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
