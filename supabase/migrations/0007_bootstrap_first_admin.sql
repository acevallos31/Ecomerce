begin;

-- Bootstrap admin configured for acevallos31@gmail.com.
-- This script promotes the selected user to admin and grants all permissions.

with target_user as (
  select id
  from app.users
  where lower(email) = lower('acevallos31@gmail.com')
  limit 1
)
update app.users u
set role = 'admin'
from target_user t
where u.id = t.id;

insert into app.admin_user_permissions (admin_user_id, permission_key, granted_by)
select t.id, p.key, t.id
from (
  select id
  from app.users
  where lower(email) = lower('acevallos31@gmail.com')
  limit 1
) t
cross join app.admin_permissions p
on conflict do nothing;

commit;
