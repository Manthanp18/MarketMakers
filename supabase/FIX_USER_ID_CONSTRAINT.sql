-- FIX: Make user_id nullable in mt5_accounts
-- Run this if you get "null value in column user_id violates not-null constraint" error

ALTER TABLE public.mt5_accounts
  ALTER COLUMN user_id DROP NOT NULL;

-- Verify the change
SELECT
  column_name,
  is_nullable,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'mt5_accounts'
  AND column_name IN ('user_id', 'owner_id');
