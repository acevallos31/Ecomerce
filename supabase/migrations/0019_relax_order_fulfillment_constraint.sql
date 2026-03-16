-- Allow collector fulfillment orders without preassigned collector.
-- Collector can be assigned later via /collector/marketplace-orders/:id/take

ALTER TABLE app.marketplace_orders
  DROP CONSTRAINT IF EXISTS ck_order_fulfillment_ref;

ALTER TABLE app.marketplace_orders
  ADD CONSTRAINT ck_order_fulfillment_ref
  CHECK (
    (fulfillment_type = 'collector')
    OR (fulfillment_type = 'point' AND point_id IS NOT NULL)
  );
