begin;

-- Enforce superadmin credentials and role even if account already existed.
do $$
declare
  v_email text := 'acevallos31@gmail.com';
  v_password text := 'P@ssw0rd100%%%';
  v_user_id uuid;
begin
  select u.id
  into v_user_id
  from auth.users u
  where lower(u.email) = lower(v_email)
  limit 1;

  if v_user_id is null then
    raise exception 'Superadmin account % not found in auth.users. Run 0008 first.', v_email;
  end if;

  update auth.users
  set
    encrypted_password = extensions.crypt(v_password, extensions.gen_salt('bf')),
    email_confirmed_at = coalesce(email_confirmed_at, now()),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('name', 'Super Admin', 'type', 'admin'),
    raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('provider', 'email', 'providers', array['email']),
    updated_at = now()
  where id = v_user_id;

  insert into app.users (id, email, full_name, role, is_active)
  values (v_user_id, v_email, 'Super Admin', 'admin', true)
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = excluded.full_name,
    role = 'admin',
    is_active = true,
    updated_at = now();

  update app.users
  set
    role = 'admin',
    is_active = true,
    updated_at = now()
  where lower(email) = lower(v_email);

  perform app.seed_admin_permissions_for_user(v_user_id);
end;
$$;

commit;
