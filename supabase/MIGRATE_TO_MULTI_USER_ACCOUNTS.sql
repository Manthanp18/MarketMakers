-- MIGRATION: Multi-user trading accounts system
-- This adds many-to-many relationship between users and trading accounts

-- =====================================================
-- STEP 1: Modify mt5_accounts table structure
-- =====================================================

-- Make user_id nullable (we're transitioning to owner_id)
ALTER TABLE public.mt5_accounts
  ALTER COLUMN user_id DROP NOT NULL;

-- Add owner_id (the main user who owns the account)
ALTER TABLE public.mt5_accounts
  ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Add API key for this account (each account gets its own key for EA)
ALTER TABLE public.mt5_accounts
  ADD COLUMN IF NOT EXISTS api_key text UNIQUE,
  ADD COLUMN IF NOT EXISTS api_key_created_at timestamptz;

-- Update existing records - set owner_id from user_id
UPDATE public.mt5_accounts
SET owner_id = user_id
WHERE owner_id IS NULL AND user_id IS NOT NULL;

-- =====================================================
-- STEP 2: Create account_access junction table
-- =====================================================

CREATE TABLE IF NOT EXISTS public.account_access (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id uuid NOT NULL REFERENCES public.mt5_accounts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(account_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_account_access_account ON public.account_access(account_id);
CREATE INDEX IF NOT EXISTS idx_account_access_user ON public.account_access(user_id);

-- =====================================================
-- STEP 3: Enable RLS on new table
-- =====================================================

ALTER TABLE public.account_access ENABLE ROW LEVEL SECURITY;

-- Users can view their own access grants
CREATE POLICY "Users can view their own access"
  ON public.account_access
  FOR SELECT
  USING (auth.uid() = user_id);

-- =====================================================
-- STEP 4: Create function to generate API keys
-- =====================================================

CREATE OR REPLACE FUNCTION public.generate_account_api_key()
RETURNS text AS $$
DECLARE
  api_key text;
BEGIN
  -- Generate a secure random API key (32 characters)
  api_key := 'mm_' || encode(gen_random_bytes(24), 'base64');
  -- Remove special characters that might cause issues
  api_key := replace(api_key, '/', '_');
  api_key := replace(api_key, '+', '-');
  api_key := replace(api_key, '=', '');
  RETURN api_key;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- STEP 5: Create function to get user's accessible accounts
-- =====================================================

CREATE OR REPLACE FUNCTION public.get_user_accounts(p_user_id uuid)
RETURNS TABLE (
  id uuid,
  account_number bigint,
  account_name text,
  broker text,
  server text,
  currency text,
  leverage int,
  status text,
  last_seen_at timestamptz,
  balance decimal(15,2),
  equity decimal(15,2),
  margin decimal(15,2),
  free_margin decimal(15,2),
  margin_level decimal(10,2),
  profit decimal(15,2),
  created_at timestamptz,
  updated_at timestamptz,
  access_type text
) AS $$
BEGIN
  RETURN QUERY
  -- Accounts where user is owner
  SELECT
    a.id,
    a.account_number,
    a.account_name,
    a.broker,
    a.server,
    a.currency,
    a.leverage,
    a.status,
    a.last_seen_at,
    a.balance,
    a.equity,
    a.margin,
    a.free_margin,
    a.margin_level,
    a.profit,
    a.created_at,
    a.updated_at,
    'owner'::text as access_type
  FROM public.mt5_accounts a
  WHERE a.owner_id = p_user_id OR a.user_id = p_user_id

  UNION

  -- Accounts where user has viewer access
  SELECT
    a.id,
    a.account_number,
    a.account_name,
    a.broker,
    a.server,
    a.currency,
    a.leverage,
    a.status,
    a.last_seen_at,
    a.balance,
    a.equity,
    a.margin,
    a.free_margin,
    a.margin_level,
    a.profit,
    a.created_at,
    a.updated_at,
    'viewer'::text as access_type
  FROM public.mt5_accounts a
  INNER JOIN public.account_access acc ON acc.account_id = a.id
  WHERE acc.user_id = p_user_id

  ORDER BY created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 6: Create function to get all trading accounts (admin)
-- =====================================================

CREATE OR REPLACE FUNCTION public.get_all_trading_accounts()
RETURNS TABLE (
  id uuid,
  account_number bigint,
  account_name text,
  broker text,
  server text,
  currency text,
  leverage int,
  status text,
  last_seen_at timestamptz,
  balance decimal(15,2),
  equity decimal(15,2),
  margin decimal(15,2),
  free_margin decimal(15,2),
  margin_level decimal(10,2),
  profit decimal(15,2),
  api_key text,
  created_at timestamptz,
  updated_at timestamptz,
  owner_username text,
  viewer_count int
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id,
    a.account_number,
    a.account_name,
    a.broker,
    a.server,
    a.currency,
    a.leverage,
    a.status,
    a.last_seen_at,
    a.balance,
    a.equity,
    a.margin,
    a.free_margin,
    a.margin_level,
    a.profit,
    a.api_key,
    a.created_at,
    a.updated_at,
    p.username as owner_username,
    (SELECT COUNT(*) FROM public.account_access WHERE account_id = a.id)::int as viewer_count
  FROM public.mt5_accounts a
  LEFT JOIN public.profiles p ON p.id = COALESCE(a.owner_id, a.user_id)
  ORDER BY a.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 7: Create function to assign account to user
-- =====================================================

CREATE OR REPLACE FUNCTION public.assign_account_to_user(
  p_account_id uuid,
  p_user_id uuid,
  p_granted_by uuid
)
RETURNS jsonb AS $$
DECLARE
  result jsonb;
BEGIN
  -- Check if already assigned
  IF EXISTS (
    SELECT 1 FROM public.account_access
    WHERE account_id = p_account_id AND user_id = p_user_id
  ) THEN
    result := jsonb_build_object('error', 'User already has access to this account');
    RETURN result;
  END IF;

  -- Insert access grant
  INSERT INTO public.account_access (account_id, user_id, granted_by)
  VALUES (p_account_id, p_user_id, p_granted_by);

  result := jsonb_build_object('success', true);
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 8: Create function to remove account access
-- =====================================================

CREATE OR REPLACE FUNCTION public.remove_account_access(
  p_account_id uuid,
  p_user_id uuid
)
RETURNS jsonb AS $$
BEGIN
  DELETE FROM public.account_access
  WHERE account_id = p_account_id AND user_id = p_user_id;

  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 9: Verify migration
-- =====================================================

-- Show structure
SELECT
  'mt5_accounts columns' as info,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'mt5_accounts'
ORDER BY ordinal_position;

-- Show account_access table
SELECT
  'account_access columns' as info,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'account_access'
ORDER BY ordinal_position;
