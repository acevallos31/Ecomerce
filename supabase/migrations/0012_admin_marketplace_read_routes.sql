-- Wrappers admin para lectura de marketplace y recompensas

CREATE OR REPLACE FUNCTION public.fn_admin_list_marketplace_products()
RETURNS TABLE (
  id uuid,
  name text,
  description text,
  tire_type text,
  tire_brand text,
  tire_model text,
  tire_size text,
  tire_condition text,
  market_type text,
  seller_type text,
  collector_id uuid,
  collector_name text,
  point_id uuid,
  point_name text,
  point_address text,
  unit_price numeric,
  stock_qty int,
  is_active bool,
  photo_url text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  SELECT
    p.id,
    p.name,
    p.description,
    p.tire_type,
    p.tire_brand,
    p.tire_model,
    p.tire_size,
    p.tire_condition::text,
    p.market_type::text,
    p.seller_type::text,
    p.collector_id,
    cu.full_name AS collector_name,
    p.point_id,
    cp.name AS point_name,
    cp.address AS point_address,
    p.unit_price,
    p.stock_qty,
    p.is_active,
    p.photo_url,
    p.created_at,
    p.updated_at
  FROM app.marketplace_products p
  LEFT JOIN app.users cu ON cu.id = p.collector_id
  LEFT JOIN app.collection_points cp ON cp.id = p.point_id
  ORDER BY p.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.fn_admin_list_marketplace_orders()
RETURNS TABLE (
  id uuid,
  buyer_id uuid,
  buyer_name text,
  buyer_address text,
  status text,
  fulfillment_type text,
  collector_id uuid,
  collector_name text,
  point_id uuid,
  point_name text,
  notes text,
  created_at timestamptz,
  updated_at timestamptz,
  product_id uuid,
  product_name text,
  quantity int,
  unit_price numeric,
  total_amount numeric
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  SELECT
    o.id,
    o.buyer_id,
    bu.full_name AS buyer_name,
    bu.address AS buyer_address,
    o.status::text,
    o.fulfillment_type::text,
    o.collector_id,
    cu.full_name AS collector_name,
    o.point_id,
    cp.name AS point_name,
    o.notes,
    o.created_at,
    o.updated_at,
    oi.product_id,
    mp.name AS product_name,
    oi.quantity,
    oi.unit_price,
    oi.line_total AS total_amount
  FROM app.marketplace_orders o
  LEFT JOIN app.users bu ON bu.id = o.buyer_id
  LEFT JOIN app.users cu ON cu.id = o.collector_id
  LEFT JOIN app.collection_points cp ON cp.id = o.point_id
  LEFT JOIN LATERAL (
    SELECT order_id, product_id, quantity, unit_price, line_total
    FROM app.marketplace_order_items i
    WHERE i.order_id = o.id
    ORDER BY i.line_no
    LIMIT 1
  ) oi ON true
  LEFT JOIN app.marketplace_products mp ON mp.id = oi.product_id
  ORDER BY o.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.fn_admin_create_reward(
  p_created_by uuid,
  p_title text,
  p_description text,
  p_points_cost int,
  p_category text,
  p_available bool
)
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  points_cost int,
  category text,
  is_available bool,
  created_at timestamptz
)
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  INSERT INTO app.rewards (title, description, points_cost, category, is_available, created_by)
  VALUES (p_title, p_description, p_points_cost, p_category, COALESCE(p_available, true), p_created_by)
  RETURNING id, title, description, points_cost, category, is_available, created_at;
$$;

REVOKE ALL ON FUNCTION public.fn_admin_list_marketplace_products() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_admin_list_marketplace_orders() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_admin_create_reward(uuid, text, text, int, text, bool) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.fn_admin_list_marketplace_products() TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_list_marketplace_orders() TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_create_reward(uuid, text, text, int, text, bool) TO service_role;
