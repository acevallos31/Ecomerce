-- Fix for ambiguous column references inside fn_marketplace_create_order_cart

CREATE OR REPLACE FUNCTION public.fn_marketplace_create_order_cart(
  p_buyer_id        uuid,
  p_items           jsonb,
  p_fulfillment_type text    DEFAULT 'collector',
  p_collector_id    uuid    DEFAULT NULL,
  p_point_id        uuid    DEFAULT NULL,
  p_notes           text    DEFAULT NULL
)
RETURNS TABLE (
  id              uuid,
  buyer_id        uuid,
  status          text,
  fulfillment_type text,
  collector_id    uuid,
  point_id        uuid,
  notes           text,
  total_amount    numeric,
  created_at      timestamptz,
  updated_at      timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = app, public, pg_catalog
AS $$
DECLARE
  v_order_id uuid;
  v_total    numeric := 0;
  v_item     jsonb;
  v_product  app.marketplace_products%ROWTYPE;
  v_qty      int;
  v_line     int := 0;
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

    SELECT mp.* INTO v_product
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
    subtotal_amount, total_amount, notes
  ) VALUES (
    p_buyer_id,
    'pending',
    p_fulfillment_type::app.fulfillment_type,
    p_collector_id,
    p_point_id,
    v_total,
    v_total,
    p_notes
  ) RETURNING app.marketplace_orders.id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_line := v_line + 1;
    v_qty  := GREATEST(COALESCE((v_item->>'quantity')::int, 1), 1);

    SELECT mp.* INTO v_product
    FROM app.marketplace_products AS mp
    WHERE mp.id = (v_item->>'product_id')::uuid;

    INSERT INTO app.marketplace_order_items (
      order_id, line_no, product_id, quantity, unit_price, line_total
    ) VALUES (
      v_order_id, v_line,
      v_product.id, v_qty,
      v_product.unit_price, (v_product.unit_price * v_qty)
    );

    UPDATE app.marketplace_products AS mp
    SET stock_qty = mp.stock_qty - v_qty, updated_at = now()
    WHERE mp.id = v_product.id;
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
    o.total_amount,
    o.created_at,
    o.updated_at
  FROM app.marketplace_orders AS o
  WHERE o.id = v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_marketplace_create_order_cart(uuid,jsonb,text,uuid,uuid,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_marketplace_create_order_cart(uuid,jsonb,text,uuid,uuid,text)
  TO service_role;
