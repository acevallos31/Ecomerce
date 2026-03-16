-- Si no existen centros de acopio/recolectores, crear un punto demo para poder regenerar catálogo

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

  IF v_point IS NULL AND v_collector IS NULL THEN
    INSERT INTO app.collection_points (
      code, name, address, latitude, longitude, capacity, current_load, phone, hours_text, is_active
    ) VALUES (
      'PT-DEMO-ECOM',
      'Centro Demo Ecomerce',
      'Zona Centro, Demo City',
      15.5000000,
      -88.0300000,
      1000,
      0,
      '+504 0000-0000',
      'Lun-Sab 08:00-18:00',
      true
    )
    ON CONFLICT (code) DO UPDATE SET is_active = true
    RETURNING id INTO v_point;
  END IF;

  DELETE FROM app.marketplace_order_items WHERE true;
  DELETE FROM app.marketplace_orders WHERE true;
  DELETE FROM app.marketplace_products WHERE true;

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
