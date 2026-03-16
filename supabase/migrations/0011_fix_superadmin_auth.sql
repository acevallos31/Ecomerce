-- Limpia registros de auth malformados para el superadmin
-- (creados con SQL directo en 0008/0009 omitiendo auth.identities)
-- y agrega wrapper para que la Edge Function pueda hacer esto si es necesario.

DO $$
BEGIN
  -- Primero limpiar identidades (FK constraint)
  DELETE FROM auth.identities
  WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'acevallos31@gmail.com'
  );
  -- Luego eliminar el usuario malformado (cascade eliminará app.users via FK)
  DELETE FROM auth.users WHERE email = 'acevallos31@gmail.com';
EXCEPTION WHEN OTHERS THEN
  NULL; -- Ignorar si no existe
END;
$$;

-- Wrapper para que la Edge Function pueda limpiar un usuario auth malformado
CREATE OR REPLACE FUNCTION public.fn_cleanup_orphaned_auth_user(p_email text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = auth, app, public, pg_catalog
AS $$
BEGIN
  DELETE FROM auth.identities
  WHERE user_id IN (
    SELECT id FROM auth.users WHERE lower(trim(email)) = lower(trim(p_email))
  );
  DELETE FROM auth.users WHERE lower(trim(email)) = lower(trim(p_email));
EXCEPTION WHEN OTHERS THEN
  NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_cleanup_orphaned_auth_user(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_cleanup_orphaned_auth_user(text) TO service_role;
