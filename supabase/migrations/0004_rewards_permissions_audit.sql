begin;

create table if not exists app.rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  points_cost integer not null check (points_cost > 0),
  category text,
  is_available boolean not null default true,
  created_by uuid not null references app.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists app.user_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app.users(id) on delete cascade,
  reward_id uuid not null references app.rewards(id) on delete cascade,
  assigned_by uuid not null references app.users(id),
  assigned_at timestamptz not null default now(),
  expires_at timestamptz,
  redeemed_at timestamptz,
  unique (user_id, reward_id, assigned_at)
);

create table if not exists app.admin_permissions (
  key text primary key,
  module_name text not null,
  action_name text not null,
  description text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into app.admin_permissions (key, module_name, action_name, description)
values
  ('admin.dashboard.view', 'general', 'view', 'Ver panel administrativo'),
  ('admin.users.view', 'users', 'view', 'Ver usuarios'),
  ('admin.users.role.update', 'users', 'update_role', 'Actualizar rol de usuario'),
  ('admin.users.delete', 'users', 'delete', 'Eliminar usuarios'),
  ('admin.rewards.view', 'rewards', 'view', 'Ver recompensas'),
  ('admin.rewards.create', 'rewards', 'create', 'Crear recompensas'),
  ('admin.marketplace.view', 'marketplace', 'view', 'Ver modulo marketplace'),
  ('admin.marketplace.products.create', 'marketplace', 'create_product', 'Crear productos'),
  ('admin.marketplace.products.update', 'marketplace', 'update_product', 'Editar productos'),
  ('admin.marketplace.products.delete', 'marketplace', 'delete_product', 'Eliminar productos'),
  ('admin.marketplace.products.reset', 'marketplace', 'reset_products', 'Resetear productos'),
  ('admin.marketplace.orders.updateStatus', 'marketplace', 'update_order_status', 'Cambiar estado de ordenes'),
  ('admin.permissions.manage', 'security', 'manage_permissions', 'Gestionar permisos de administradores')
on conflict (key) do nothing;

create table if not exists app.admin_user_permissions (
  admin_user_id uuid not null references app.users(id) on delete cascade,
  permission_key text not null references app.admin_permissions(key) on delete restrict,
  granted_by uuid references app.users(id),
  granted_at timestamptz not null default now(),
  primary key (admin_user_id, permission_key)
);

create table if not exists app.audit_log (
  id bigserial primary key,
  actor_user_id uuid references app.users(id),
  entity_name text not null,
  entity_id text not null,
  action_name text not null,
  before_data jsonb,
  after_data jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

commit;
