begin;

create table if not exists app.marketplace_products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  description text,
  tire_type text not null,
  tire_brand text,
  tire_model text,
  tire_size text,
  tire_condition app.tire_condition,
  market_type app.market_type not null default 'resale',
  seller_type app.seller_type not null,
  collector_id uuid references app.users(id) on delete set null,
  point_id uuid references app.collection_points(id) on delete set null,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  stock_qty integer not null check (stock_qty >= 0),
  is_active boolean not null default true,
  photo_url text,
  created_by uuid not null references app.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_marketplace_product_seller_ref check (
    (seller_type = 'collector' and collector_id is not null)
    or (seller_type = 'point' and point_id is not null)
    or (seller_type = 'mixed' and (collector_id is not null or point_id is not null))
  )
);

create table if not exists app.marketplace_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references app.users(id),
  status app.order_status not null default 'pending',
  fulfillment_type app.fulfillment_type not null,
  collector_id uuid references app.users(id) on delete set null,
  point_id uuid references app.collection_points(id) on delete set null,
  subtotal_amount numeric(12, 2) not null default 0 check (subtotal_amount >= 0),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_order_fulfillment_ref check (
    (fulfillment_type = 'collector' and collector_id is not null)
    or (fulfillment_type = 'point' and point_id is not null)
  )
);

create table if not exists app.marketplace_order_items (
  order_id uuid not null references app.marketplace_orders(id) on delete cascade,
  line_no integer not null check (line_no > 0),
  product_id uuid not null references app.marketplace_products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0),
  primary key (order_id, line_no)
);

create table if not exists app.marketplace_order_status_history (
  id bigserial primary key,
  order_id uuid not null references app.marketplace_orders(id) on delete cascade,
  previous_status app.order_status,
  next_status app.order_status not null,
  changed_by uuid not null references app.users(id),
  changed_at timestamptz not null default now(),
  reason text
);

commit;
