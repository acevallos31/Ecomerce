BEGIN;

ALTER TABLE app.marketplace_orders
  ADD COLUMN IF NOT EXISTS card_last4 char(4);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ck_marketplace_orders_card_last4_digits'
  ) THEN
    ALTER TABLE app.marketplace_orders
      ADD CONSTRAINT ck_marketplace_orders_card_last4_digits
      CHECK (card_last4 IS NULL OR card_last4 ~ '^[0-9]{4}$');
  END IF;
END $$;

DROP FUNCTION IF EXISTS public.fn_marketplace_create_order(uuid,uuid,int,text,uuid,uuid,text);
CREATE FUNCTION public.fn_marketplace_create_order(
  p_buyer_id uuid,
  p_product_id uuid,
  p_quantity int,
  p_fulfillment_type text,
  p_collector_id uuid,
  p_point_id uuid,
  p_notes text,
  p_card_last4 text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  buyer_id uuid,
  status text,
  fulfillment_type text,
  collector_id uuid,
  point_id uuid,
  notes text,
  card_last4 text,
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
  FROM app.marketplace_products AS mp
  WHERE mp.id = p_product_id AND mp.is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no disponible';
  END IF;

  IF v_product.stock_qty < v_qty THEN
    RAISE EXCEPTION 'Stock insuficiente';
  END IF;

  IF p_fulfillment_type = 'point' AND p_point_id IS NULL THEN
    RAISE EXCEPTION 'pointId es requerido para entrega en centro de acopio';
  END IF;

  INSERT INTO app.marketplace_orders (
    buyer_id, status, fulfillment_type, collector_id, point_id,
    subtotal_amount, total_amount, notes, card_last4
  ) VALUES (
    p_buyer_id,
    'pending',
    p_fulfillment_type::app.fulfillment_type,
    p_collector_id,
    p_point_id,
    (v_product.unit_price * v_qty),
    (v_product.unit_price * v_qty),
    p_notes,
    NULLIF(trim(p_card_last4), '')
  ) RETURNING id INTO v_order_id;

  INSERT INTO app.marketplace_order_items (
    order_id, line_no, product_id, quantity, unit_price, line_total
  ) VALUES (
    v_order_id, 1, v_product.id, v_qty, v_product.unit_price, (v_product.unit_price * v_qty)
  );

  UPDATE app.marketplace_products
  SET stock_qty = stock_qty - v_qty, updated_at = now()
  WHERE app.marketplace_products.id = v_product.id;

  RETURN QUERY
  SELECT
    o.id,
    o.buyer_id,
    o.status::text,
    o.fulfillment_type::text,
    o.collector_id,
    o.point_id,
    o.notes,
    o.card_last4::text,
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

DROP FUNCTION IF EXISTS public.fn_marketplace_create_order_cart(uuid,jsonb,text,uuid,uuid,text);
CREATE FUNCTION public.fn_marketplace_create_order_cart(
  p_buyer_id uuid,
  p_items jsonb,
  p_fulfillment_type text DEFAULT 'collector',
  p_collector_id uuid DEFAULT NULL,
  p_point_id uuid DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_card_last4 text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  buyer_id uuid,
  status text,
  fulfillment_type text,
  collector_id uuid,
  point_id uuid,
  notes text,
  card_last4 text,
  total_amount numeric,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
DECLARE
  v_order_id uuid;
  v_total numeric := 0;
  v_item jsonb;
  v_product app.marketplace_products%ROWTYPE;
  v_qty int;
  v_line int := 0;
BEGIN
  IF p_fulfillment_type = 'point' AND p_point_id IS NULL THEN
    RAISE EXCEPTION 'pointId es requerido para entrega en centro de acopio';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'El carrito está vacío';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := GREATEST(COALESCE((v_item->>'quantity')::int, 1), 1);

    SELECT * INTO v_product
    FROM app.marketplace_products AS mp
    WHERE mp.id = (v_item->>'product_id')::uuid AND mp.is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no disponible o inactivo';
    END IF;

    IF v_product.stock_qty < v_qty THEN
      RAISE EXCEPTION 'Stock insuficiente para "%"', v_product.name;
    END IF;

    v_total := v_total + (v_product.unit_price * v_qty);
  END LOOP;

  INSERT INTO app.marketplace_orders (
    buyer_id, status, fulfillment_type, collector_id, point_id,
    subtotal_amount, total_amount, notes, card_last4
  ) VALUES (
    p_buyer_id,
    'pending',
    p_fulfillment_type::app.fulfillment_type,
    p_collector_id,
    p_point_id,
    v_total,
    v_total,
    p_notes,
    NULLIF(trim(p_card_last4), '')
  ) RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_line := v_line + 1;
    v_qty := GREATEST(COALESCE((v_item->>'quantity')::int, 1), 1);

    SELECT * INTO v_product
    FROM app.marketplace_products AS mp
    WHERE mp.id = (v_item->>'product_id')::uuid;

    INSERT INTO app.marketplace_order_items (
      order_id, line_no, product_id, quantity, unit_price, line_total
    ) VALUES (
      v_order_id, v_line,
      v_product.id, v_qty,
      v_product.unit_price, (v_product.unit_price * v_qty)
    );

    UPDATE app.marketplace_products
    SET stock_qty = stock_qty - v_qty, updated_at = now()
    WHERE app.marketplace_products.id = v_product.id;
  END LOOP;

  RETURN QUERY
  SELECT
    o.id,
    o.buyer_id,
    o.status::text,
    o.fulfillment_type::text,
    o.collector_id,
    o.point_id,
    o.notes,
    o.card_last4::text,
    o.total_amount,
    o.created_at,
    o.updated_at
  FROM app.marketplace_orders o
  WHERE o.id = v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_marketplace_create_order(uuid,uuid,int,text,uuid,uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_marketplace_create_order(uuid,uuid,int,text,uuid,uuid,text,text) TO service_role;

REVOKE ALL ON FUNCTION public.fn_marketplace_create_order_cart(uuid,jsonb,text,uuid,uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_marketplace_create_order_cart(uuid,jsonb,text,uuid,uuid,text,text) TO service_role;

COMMIT;
