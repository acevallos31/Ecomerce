begin;

alter table app.users enable row level security;
alter table app.collection_points enable row level security;
alter table app.collection_point_accepted_types enable row level security;
alter table app.marketplace_products enable row level security;
alter table app.marketplace_orders enable row level security;
alter table app.marketplace_order_items enable row level security;
alter table app.marketplace_order_status_history enable row level security;
alter table app.rewards enable row level security;
alter table app.user_rewards enable row level security;
alter table app.admin_permissions enable row level security;
alter table app.admin_user_permissions enable row level security;
alter table app.audit_log enable row level security;

-- users
create policy users_select_self_or_admin on app.users
for select using (
  id = auth.uid()
  or app.has_admin_permission('admin.users.view')
);

create policy users_update_self_or_admin_role on app.users
for update using (
  id = auth.uid()
  or app.has_admin_permission('admin.users.role.update')
)
with check (
  id = auth.uid()
  or app.has_admin_permission('admin.users.role.update')
);

-- collection points (read for authenticated users)
create policy points_select_authenticated on app.collection_points
for select using (auth.uid() is not null);

create policy point_types_select_authenticated on app.collection_point_accepted_types
for select using (auth.uid() is not null);

-- products
create policy products_select_authenticated on app.marketplace_products
for select using (auth.uid() is not null and is_active = true);

create policy products_insert_admin on app.marketplace_products
for insert with check (app.has_admin_permission('admin.marketplace.products.create'));

create policy products_update_admin on app.marketplace_products
for update using (app.has_admin_permission('admin.marketplace.products.update'))
with check (app.has_admin_permission('admin.marketplace.products.update'));

create policy products_delete_admin on app.marketplace_products
for delete using (app.has_admin_permission('admin.marketplace.products.delete'));

-- orders
create policy orders_select_owner_collector_or_admin on app.marketplace_orders
for select using (
  buyer_id = auth.uid()
  or collector_id = auth.uid()
  or app.has_admin_permission('admin.marketplace.view')
);

create policy orders_insert_buyer on app.marketplace_orders
for insert with check (buyer_id = auth.uid());

create policy orders_update_collector_or_admin on app.marketplace_orders
for update using (
  collector_id = auth.uid()
  or app.has_admin_permission('admin.marketplace.orders.updateStatus')
)
with check (
  collector_id = auth.uid()
  or app.has_admin_permission('admin.marketplace.orders.updateStatus')
);

create policy order_items_select_by_order_access on app.marketplace_order_items
for select using (
  exists (
    select 1
    from app.marketplace_orders o
    where o.id = marketplace_order_items.order_id
      and (
        o.buyer_id = auth.uid()
        or o.collector_id = auth.uid()
        or app.has_admin_permission('admin.marketplace.view')
      )
  )
);

create policy order_items_insert_by_buyer on app.marketplace_order_items
for insert with check (
  exists (
    select 1
    from app.marketplace_orders o
    where o.id = marketplace_order_items.order_id
      and o.buyer_id = auth.uid()
  )
);

-- rewards
create policy rewards_select_admin on app.rewards
for select using (app.has_admin_permission('admin.rewards.view'));

create policy rewards_insert_admin on app.rewards
for insert with check (app.has_admin_permission('admin.rewards.create'));

create policy user_rewards_select_self_or_admin on app.user_rewards
for select using (
  user_id = auth.uid()
  or app.has_admin_permission('admin.rewards.view')
);

-- admin permissions
create policy admin_permissions_select_manage on app.admin_permissions
for select using (app.has_admin_permission('admin.permissions.manage'));

create policy admin_user_permissions_select_manage on app.admin_user_permissions
for select using (app.has_admin_permission('admin.permissions.manage'));

create policy admin_user_permissions_modify_manage on app.admin_user_permissions
for all using (app.has_admin_permission('admin.permissions.manage'))
with check (app.has_admin_permission('admin.permissions.manage'));

-- audit log
create policy audit_log_select_admin on app.audit_log
for select using (app.has_admin_permission('admin.permissions.manage'));

commit;
