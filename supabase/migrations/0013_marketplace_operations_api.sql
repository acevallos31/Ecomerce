-- Operaciones marketplace para API tipo e-commerce

CREATE OR REPLACE FUNCTION public.fn_marketplace_list_orders(p_user_id uuid)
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
    SELECT i.order_id, i.product_id, i.quantity, i.unit_price, i.line_total
    FROM app.marketplace_order_items i
    WHERE i.order_id = o.id
    ORDER BY i.line_no
    LIMIT 1
  ) oi ON true
  LEFT JOIN app.marketplace_products mp ON mp.id = oi.product_id
  WHERE o.buyer_id = p_user_id
  ORDER BY o.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.fn_marketplace_create_order(
  p_buyer_id uuid,
  p_product_id uuid,
  p_quantity int,
  p_fulfillment_type text,
  p_collector_id uuid,
  p_point_id uuid,
  p_notes text
)
RETURNS TABLE (
  id uuid,
  buyer_id uuid,
  status text,
  fulfillment_type text,
  collector_id uuid,
  point_id uuid,
  notes text,
  created_at timestamptz,
  updated_at timestamptz,
  product_id uuid,
  product_name text,
  quantity int,
  unit_price numeric,
  total_amount numeric
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
DECLARE
  v_product app.marketplace_products%ROWTYPE;
  v_order_id uuid;
  v_qty int := GREATEST(COALESCE(p_quantity, 1), 1);
BEGIN
  SELECT * INTO v_product
  FROM app.marketplace_products
  WHERE id = p_product_id AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no disponible';
  END IF;

  IF v_product.stock_qty < v_qty THEN
    RAISE EXCEPTION 'Stock insuficiente';
  END IF;

  IF p_fulfillment_type = 'collector' AND p_collector_id IS NULL THEN
    RAISE EXCEPTION 'collectorId es requerido';
  END IF;

  IF p_fulfillment_type = 'point' AND p_point_id IS NULL THEN
    RAISE EXCEPTION 'pointId es requerido';
  END IF;

  INSERT INTO app.marketplace_orders (
    buyer_id, status, fulfillment_type, collector_id, point_id,
    subtotal_amount, total_amount, notes
  ) VALUES (
    p_buyer_id,
    'pending',
    p_fulfillment_type::app.fulfillment_type,
    p_collector_id,
    p_point_id,
    (v_product.unit_price * v_qty),
    (v_product.unit_price * v_qty),
    p_notes
  ) RETURNING id INTO v_order_id;

  INSERT INTO app.marketplace_order_items (
    order_id, line_no, product_id, quantity, unit_price, line_total
  ) VALUES (
    v_order_id, 1, v_product.id, v_qty, v_product.unit_price, (v_product.unit_price * v_qty)
  );

  UPDATE app.marketplace_products
  SET stock_qty = stock_qty - v_qty, updated_at = now()
  WHERE id = v_product.id;

  RETURN QUERY
  SELECT
    o.id,
    o.buyer_id,
    o.status::text,
    o.fulfillment_type::text,
    o.collector_id,
    o.point_id,
    o.notes,
    o.created_at,
    o.updated_at,
    v_product.id,
    v_product.name,
    v_qty,
    v_product.unit_price,
    (v_product.unit_price * v_qty)
  FROM app.marketplace_orders o
  WHERE o.id = v_order_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_collector_list_marketplace_orders(p_collector_id uuid, p_include_history bool DEFAULT false)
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
    SELECT i.order_id, i.product_id, i.quantity, i.unit_price, i.line_total
    FROM app.marketplace_order_items i
    WHERE i.order_id = o.id
    ORDER BY i.line_no
    LIMIT 1
  ) oi ON true
  LEFT JOIN app.marketplace_products mp ON mp.id = oi.product_id
  WHERE o.fulfillment_type = 'collector'
    AND (
      (p_include_history = false AND o.status IN ('available','pending','in-progress') AND (o.collector_id IS NULL OR o.collector_id = p_collector_id))
      OR (p_include_history = true AND (o.collector_id = p_collector_id OR o.collector_id IS NULL))
    )
  ORDER BY o.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.fn_collector_take_marketplace_order(p_order_id uuid, p_collector_id uuid)
RETURNS TABLE (id uuid, status text, collector_id uuid, updated_at timestamptz)
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  UPDATE app.marketplace_orders
  SET collector_id = p_collector_id,
      status = CASE WHEN status = 'available' THEN 'pending'::app.order_status ELSE status END,
      updated_at = now()
  WHERE id = p_order_id
    AND fulfillment_type = 'collector'
    AND (collector_id IS NULL OR collector_id = p_collector_id)
  RETURNING id, status::text, collector_id, updated_at;
$$;

CREATE OR REPLACE FUNCTION public.fn_collector_set_marketplace_order_status(p_order_id uuid, p_collector_id uuid, p_status text)
RETURNS TABLE (id uuid, status text, collector_id uuid, updated_at timestamptz)
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  UPDATE app.marketplace_orders
  SET status = p_status::app.order_status,
      updated_at = now()
  WHERE id = p_order_id
    AND fulfillment_type = 'collector'
    AND collector_id = p_collector_id
  RETURNING id, status::text, collector_id, updated_at;
$$;

CREATE OR REPLACE FUNCTION public.fn_admin_create_marketplace_product(
  p_created_by uuid,
  p_name text,
  p_description text,
  p_tire_type text,
  p_tire_condition text,
  p_unit_price numeric,
  p_stock_qty int,
  p_seller_type text,
  p_collector_id uuid,
  p_point_id uuid,
  p_is_active bool,
  p_photo_url text
)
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
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
DECLARE
  v_sku text := 'SKU-' || to_char(now(), 'YYYYMMDDHH24MISSMS');
  v_id uuid;
BEGIN
  INSERT INTO app.marketplace_products (
    sku, name, description, tire_type, tire_condition, market_type,
    seller_type, collector_id, point_id, unit_price, stock_qty,
    is_active, photo_url, created_by
  ) VALUES (
    v_sku,
    p_name,
    p_description,
    p_tire_type,
    NULLIF(p_tire_condition,'')::app.tire_condition,
    'resale',
    p_seller_type::app.seller_type,
    p_collector_id,
    p_point_id,
    COALESCE(p_unit_price,0),
    GREATEST(COALESCE(p_stock_qty,0),0),
    COALESCE(p_is_active,true),
    p_photo_url,
    p_created_by
  ) RETURNING app.marketplace_products.id INTO v_id;

  RETURN QUERY
  SELECT * FROM public.fn_admin_list_marketplace_products() p
  WHERE p.id = v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_admin_update_marketplace_product(
  p_id uuid,
  p_name text,
  p_description text,
  p_tire_type text,
  p_tire_condition text,
  p_unit_price numeric,
  p_stock_qty int,
  p_seller_type text,
  p_collector_id uuid,
  p_point_id uuid,
  p_is_active bool,
  p_photo_url text
)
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
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
BEGIN
  UPDATE app.marketplace_products SET
    name = COALESCE(p_name, name),
    description = COALESCE(p_description, description),
    tire_type = COALESCE(p_tire_type, tire_type),
    tire_condition = COALESCE(NULLIF(p_tire_condition,'')::app.tire_condition, tire_condition),
    unit_price = COALESCE(p_unit_price, unit_price),
    stock_qty = COALESCE(p_stock_qty, stock_qty),
    seller_type = COALESCE(p_seller_type::app.seller_type, seller_type),
    collector_id = COALESCE(p_collector_id, collector_id),
    point_id = COALESCE(p_point_id, point_id),
    is_active = COALESCE(p_is_active, is_active),
    photo_url = COALESCE(p_photo_url, photo_url),
    updated_at = now()
  WHERE id = p_id;

  RETURN QUERY
  SELECT * FROM public.fn_admin_list_marketplace_products() p
  WHERE p.id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_admin_delete_marketplace_product(p_id uuid)
RETURNS void
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  UPDATE app.marketplace_products
  SET is_active = false, updated_at = now()
  WHERE id = p_id;
$$;

CREATE OR REPLACE FUNCTION public.fn_admin_set_marketplace_order_status(p_order_id uuid, p_status text)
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
LANGUAGE sql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
  UPDATE app.marketplace_orders
  SET status = p_status::app.order_status,
      updated_at = now()
  WHERE id = p_order_id;

  SELECT * FROM public.fn_admin_list_marketplace_orders() o
  WHERE o.id = p_order_id
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.fn_admin_reset_marketplace_products(p_admin_id uuid)
RETURNS TABLE (count int)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
DECLARE
  v_point uuid;
  v_collector uuid;
  v_count int := 0;
  v_names text[] := ARRAY['Laptop Gamer', 'Smartphone Premium', 'Auriculares Inalambricos', 'Teclado Mecanico', 'Camara Deportiva', 'Silla Ergonomica', 'Monitor 27 4K', 'Mochila Urbana', 'Reloj Inteligente', 'Impresora Multifuncion', 'Coleccionable Vintage', 'Bicicleta Urbana'];
  v_cats text[] := ARRAY['Electrónica', 'Tecnología', 'Accesorios', 'Hogar', 'Coleccionables', 'Movilidad'];
  i int;
  v_name text;
  v_cat text;
  v_price numeric;
  v_stock int;
BEGIN
  SELECT id INTO v_point FROM app.collection_points WHERE is_active = true LIMIT 1;
  SELECT id INTO v_collector FROM app.users WHERE role = 'collector' AND is_active = true LIMIT 1;

  DELETE FROM app.marketplace_order_items;
  DELETE FROM app.marketplace_orders;
  DELETE FROM app.marketplace_products;

  FOR i IN 1..array_length(v_names, 1) LOOP
    v_name := v_names[i];
    v_cat := v_cats[1 + ((i - 1) % array_length(v_cats, 1))];
    v_price := (80 + (random() * 420))::numeric(12,2);
    v_stock := 1 + floor(random() * 24)::int;

    IF v_point IS NOT NULL THEN
      INSERT INTO app.marketplace_products (
        sku, name, description, tire_type, tire_condition, market_type,
        seller_type, point_id, unit_price, stock_qty, is_active, created_by
      ) VALUES (
        'SKU-RST-' || i || '-' || to_char(now(), 'HH24MISSMS'),
        v_name,
        'Producto demo e-commerce (' || v_cat || ')',
        v_cat,
        'buena',
        'resale',
        'point',
        v_point,
        v_price,
        v_stock,
        true,
        p_admin_id
      );
      v_count := v_count + 1;
    ELSIF v_collector IS NOT NULL THEN
      INSERT INTO app.marketplace_products (
        sku, name, description, tire_type, tire_condition, market_type,
        seller_type, collector_id, unit_price, stock_qty, is_active, created_by
      ) VALUES (
        'SKU-RST-' || i || '-' || to_char(now(), 'HH24MISSMS'),
        v_name,
        'Producto demo e-commerce (' || v_cat || ')',
        v_cat,
        'buena',
        'resale',
        'collector',
        v_collector,
        v_price,
        v_stock,
        true,
        p_admin_id
      );
      v_count := v_count + 1;
    END IF;
  END LOOP;

  RETURN QUERY SELECT v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_marketplace_list_orders(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_marketplace_create_order(uuid,uuid,int,text,uuid,uuid,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_collector_list_marketplace_orders(uuid,bool) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_collector_take_marketplace_order(uuid,uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_collector_set_marketplace_order_status(uuid,uuid,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_admin_create_marketplace_product(uuid,text,text,text,text,numeric,int,text,uuid,uuid,bool,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_admin_update_marketplace_product(uuid,text,text,text,text,numeric,int,text,uuid,uuid,bool,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_admin_delete_marketplace_product(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_admin_set_marketplace_order_status(uuid,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_admin_reset_marketplace_products(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.fn_marketplace_list_orders(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_marketplace_create_order(uuid,uuid,int,text,uuid,uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_collector_list_marketplace_orders(uuid,bool) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_collector_take_marketplace_order(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_collector_set_marketplace_order_status(uuid,uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_create_marketplace_product(uuid,text,text,text,text,numeric,int,text,uuid,uuid,bool,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_update_marketplace_product(uuid,text,text,text,text,numeric,int,text,uuid,uuid,bool,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_delete_marketplace_product(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_set_marketplace_order_status(uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_admin_reset_marketplace_products(uuid) TO service_role;
