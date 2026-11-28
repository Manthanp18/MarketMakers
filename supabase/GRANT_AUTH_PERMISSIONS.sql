-- GRANT PERMISSIONS FOR AUTH.USERS ACCESS
-- This allows the service role to access auth.users table

-- Grant select on auth.users to service_role
GRANT SELECT ON auth.users TO service_role;

-- Grant select on auth schema tables to authenticated users (for certain operations)
GRANT USAGE ON SCHEMA auth TO authenticated;

-- Verify the grants
SELECT
  grantee,
  table_schema,
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'auth'
  AND table_name = 'users'
ORDER BY grantee, privilege_type;
