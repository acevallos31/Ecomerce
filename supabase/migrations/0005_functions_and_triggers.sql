begin;

create or replace function app.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function app.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = app, public
as $$
begin
  insert into app.users (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1), 'Nuevo Usuario'),
    coalesce((new.raw_user_meta_data ->> 'type')::app.user_role, 'cliente')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_auth_user_created on auth.users;
create trigger trg_auth_user_created
after insert on auth.users
for each row execute function app.handle_new_auth_user();

create or replace function app.current_user_role()
returns app.user_role
language sql
stable
as $$
  select u.role
  from app.users u
  where u.id = auth.uid();
$$;

create or replace function app.has_admin_permission(permission_key text)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from app.users me
    where me.id = auth.uid()
      and me.role = 'admin'
      and (
        not exists (
          select 1
          from app.admin_user_permissions ap0
          where ap0.admin_user_id = me.id
        )
        or exists (
          select 1
          from app.admin_user_permissions aup
          where aup.admin_user_id = me.id
            and aup.permission_key = permission_key
        )
      )
  );
$$;

create or replace function app.can_manage_all_admin_permissions()
returns boolean
language sql
stable
as $$
  select app.has_admin_permission('admin.permissions.manage');
$$;

create or replace function app.seed_admin_permissions_for_user(admin_id uuid)
returns void
language plpgsql
security definer
set search_path = app, public
as $$
begin
  insert into app.admin_user_permissions (admin_user_id, permission_key, granted_by)
  select admin_id, p.key, admin_id
  from app.admin_permissions p
  on conflict do nothing;
end;
$$;

-- Automatic updated_at maintenance
create trigger trg_users_set_updated_at
before update on app.users
for each row execute function app.set_updated_at();

create trigger trg_collection_points_set_updated_at
before update on app.collection_points
for each row execute function app.set_updated_at();

create trigger trg_marketplace_products_set_updated_at
before update on app.marketplace_products
for each row execute function app.set_updated_at();

create trigger trg_marketplace_orders_set_updated_at
before update on app.marketplace_orders
for each row execute function app.set_updated_at();

create trigger trg_rewards_set_updated_at
before update on app.rewards
for each row execute function app.set_updated_at();

commit;
