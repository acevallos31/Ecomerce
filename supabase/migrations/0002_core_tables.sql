begin;

create table if not exists app.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  role app.user_role not null default 'cliente',
  address text,
  points_balance integer not null default 0 check (points_balance >= 0),
  level_name text not null default 'Eco Starter',
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists app.collection_points (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  address text not null,
  latitude numeric(10, 7) not null,
  longitude numeric(10, 7) not null,
  capacity integer not null check (capacity > 0),
  current_load integer not null default 0 check (current_load >= 0),
  phone text,
  hours_text text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_collection_point_load check (current_load <= capacity)
);

create table if not exists app.collection_point_accepted_types (
  point_id uuid not null references app.collection_points(id) on delete cascade,
  tire_type text not null,
  primary key (point_id, tire_type)
);

commit;
