-- Update get_all_users function to include account count
CREATE OR REPLACE FUNCTION public.get_all_users()
RETURNS TABLE (
  id uuid,
  username text,
  email text,
  full_name text,
  role text,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz,
  created_by uuid,
  account_count bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.username,
    p.email,
    p.full_name,
    p.role,
    p.is_active,
    p.created_at,
    p.updated_at,
    p.created_by,
    COUNT(aa.account_id) as account_count
  FROM public.profiles p
  LEFT JOIN public.account_access aa ON aa.user_id = p.id
  GROUP BY p.id, p.username, p.email, p.full_name, p.role, p.is_active, p.created_at, p.updated_at, p.created_by
  ORDER BY p.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
