begin;

-- Seed/ensure superadmin account in auth + app schemas.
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
    v_user_id := gen_random_uuid();

    insert into auth.users (
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      created_at,
      updated_at
    )
    values (
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      extensions.crypt(v_password, extensions.gen_salt('bf')),
      now(),
      jsonb_build_object('provider', 'email', 'providers', array['email']),
      jsonb_build_object('name', 'Super Admin', 'type', 'admin'),
      false,
      now(),
      now()
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    )
    values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email),
      'email',
      v_user_id::text,
      now(),
      now(),
      now()
    )
    on conflict (provider, provider_id) do nothing;
  end if;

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

  select u.id
  into v_user_id
  from app.users u
  where lower(u.email) = lower(v_email)
  limit 1;

  if v_user_id is not null then
    perform app.seed_admin_permissions_for_user(v_user_id);
  end if;
end;
$$;

commit;
