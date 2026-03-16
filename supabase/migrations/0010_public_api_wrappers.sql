-- Funciones wrapper en public schema para que la Edge Function pueda
-- consultar app schema sin necesidad de exponerlo en PostgREST.
-- Solo service_role puede invocarlas directamente.

-- ─── Perfil de usuario ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_get_user_profile(p_user_id uuid)
RETURNS TABLE (
  id uuid, email text, full_name text, phone text, role text,
  address text, points_balance int, level_name text,
  avatar_url text, is_active bool, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  SELECT u.id, u.email, u.full_name, u.phone, u.role::text,
         u.address, u.points_balance, u.level_name,
         u.avatar_url, u.is_active, u.created_at
  FROM app.users u
  WHERE u.id = p_user_id;
$$;

-- ─── Puntos de recolección activos ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_get_collection_points()
RETURNS TABLE (
  id uuid, code text, name text, address text,
  latitude numeric, longitude numeric,
  capacity int, current_load int,
  phone text, hours_text text, is_active bool, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  SELECT cp.id, cp.code, cp.name, cp.address,
         cp.latitude, cp.longitude,
         cp.capacity, cp.current_load,
         cp.phone, cp.hours_text, cp.is_active, cp.created_at
  FROM app.collection_points cp
  WHERE cp.is_active = true
  ORDER BY cp.name;
$$;

-- ─── Recompensas ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_get_rewards()
RETURNS TABLE (
  id uuid, title text, description text,
  points_cost int, category text, is_available bool, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  SELECT r.id, r.title, r.description,
         r.points_cost, r.category, r.is_available, r.created_at
  FROM app.rewards r
  ORDER BY r.created_at DESC;
$$;

-- ─── Buscar usuario en auth.users por email ──────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_find_auth_user_id(p_email text)
RETURNS TABLE (id uuid)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = auth, public, pg_catalog
AS $$
  SELECT au.id FROM auth.users au
  WHERE lower(trim(au.email)) = lower(trim(p_email))
  LIMIT 1;
$$;

-- ─── Upsert superadmin en app.users ─────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_upsert_superadmin(p_id uuid, p_email text)
RETURNS void
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  INSERT INTO app.users (id, email, full_name, role, is_active)
  VALUES (p_id, p_email, 'Super Admin', 'admin', true)
  ON CONFLICT (id) DO UPDATE SET
    email      = EXCLUDED.email,
    full_name  = EXCLUDED.full_name,
    role       = 'admin',
    is_active  = true,
    updated_at = now();
$$;

-- ─── Verificar rol de admin ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_get_user_role(p_user_id uuid)
RETURNS TABLE (role text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  SELECT u.role::text FROM app.users u
  WHERE u.id = p_user_id AND u.is_active = true;
$$;

-- ─── Listar todos los usuarios (admin) ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_list_users()
RETURNS TABLE (
  id uuid, email text, full_name text, phone text, role text,
  address text, points_balance int, level_name text,
  avatar_url text, is_active bool, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  SELECT u.id, u.email, u.full_name, u.phone, u.role::text,
         u.address, u.points_balance, u.level_name,
         u.avatar_url, u.is_active, u.created_at
  FROM app.users u
  ORDER BY u.created_at DESC;
$$;

-- ─── Crear usuario en app.users ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_create_app_user(
  p_id      uuid,
  p_email   text,
  p_name    text,
  p_role    text,
  p_phone   text DEFAULT NULL,
  p_address text DEFAULT NULL
)
RETURNS TABLE (
  id uuid, email text, full_name text, phone text, role text,
  address text, points_balance int, level_name text,
  avatar_url text, is_active bool, created_at timestamptz
)
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  INSERT INTO app.users (id, email, full_name, role, phone, address, is_active)
  VALUES (p_id, p_email, p_name, p_role::app.user_role, p_phone, p_address, true)
  RETURNING id, email, full_name, phone, role::text,
            address, points_balance, level_name,
            avatar_url, is_active, created_at;
$$;

-- ─── Actualizar usuario en app.users ────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_update_app_user(
  p_id      uuid,
  p_name    text DEFAULT NULL,
  p_email   text DEFAULT NULL,
  p_phone   text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_role    text DEFAULT NULL
)
RETURNS TABLE (
  id uuid, email text, full_name text, phone text, role text,
  address text, points_balance int, level_name text,
  avatar_url text, is_active bool, created_at timestamptz
)
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  UPDATE app.users SET
    full_name  = COALESCE(p_name,    full_name),
    email      = COALESCE(p_email,   email),
    phone      = COALESCE(p_phone,   phone),
    address    = COALESCE(p_address, address),
    role       = COALESCE(p_role::app.user_role, role),
    updated_at = now()
  WHERE id = p_id
  RETURNING id, email, full_name, phone, role::text,
            address, points_balance, level_name,
            avatar_url, is_active, created_at;
$$;

-- ─── Desactivar usuario (soft delete) ────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_deactivate_user(p_id uuid)
RETURNS void
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  UPDATE app.users SET is_active = false, updated_at = now() WHERE id = p_id;
$$;

-- ─── Cambiar rol de usuario ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_set_user_role(p_id uuid, p_role text)
RETURNS TABLE (id uuid, email text, full_name text, role text)
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  UPDATE app.users SET role = p_role::app.user_role, updated_at = now()
  WHERE id = p_id
  RETURNING id, email, full_name, role::text;
$$;

-- ─── Permisos: solo service_role puede invocar estas funciones ────────────────
REVOKE ALL ON FUNCTION public.fn_get_user_profile(uuid)            FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_get_collection_points()           FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_get_rewards()                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_find_auth_user_id(text)           FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_upsert_superadmin(uuid, text)     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_get_user_role(uuid)               FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_list_users()                      FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_create_app_user(uuid,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_update_app_user(uuid,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_deactivate_user(uuid)             FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_set_user_role(uuid, text)         FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.fn_get_user_profile(uuid)            TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_get_collection_points()           TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_get_rewards()                     TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_find_auth_user_id(text)           TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_upsert_superadmin(uuid, text)     TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_get_user_role(uuid)               TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_list_users()                      TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_create_app_user(uuid,text,text,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_update_app_user(uuid,text,text,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_deactivate_user(uuid)             TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_set_user_role(uuid, text)         TO service_role;
