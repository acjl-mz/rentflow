create or replace function private.manage_business_member(
  p_business_id uuid,
  p_user_id uuid,
  p_role text default null,
  p_status text default null
)
returns void
language plpgsql
security definer
set search_path = 'pg_catalog'
as $function$
declare
  v_actor uuid := (select auth.uid());
  v_actor_role text;
  v_target_role text;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_role is null and p_status is null then
    raise exception 'No changes supplied' using errcode = '22023';
  end if;
  if p_role is not null and p_role not in ('admin','manager','operations','finance','viewer') then
    raise exception 'Invalid member role' using errcode = '22023';
  end if;
  if p_status is not null and p_status not in ('active','suspended','revoked') then
    raise exception 'Invalid member status' using errcode = '22023';
  end if;

  select role into v_actor_role
  from public.business_memberships
  where business_id = p_business_id and user_id = v_actor and status = 'active';

  if v_actor_role not in ('owner','admin') or v_actor_role is null then
    raise exception 'Business permission denied' using errcode = '42501';
  end if;

  select role into v_target_role
  from public.business_memberships
  where business_id = p_business_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;
  if v_target_role = 'owner' then
    raise exception 'Owner membership cannot be changed here' using errcode = '42501';
  end if;
  if v_actor_role = 'admin' and v_target_role = 'admin' then
    raise exception 'Only the owner can manage another administrator' using errcode = '42501';
  end if;
  if v_actor = p_user_id then
    raise exception 'You cannot change your own membership' using errcode = '42501';
  end if;
  if p_role = 'admin' and v_actor_role <> 'owner' then
    raise exception 'Only the owner can assign administrator role' using errcode = '42501';
  end if;

  update public.business_memberships
  set role = coalesce(p_role, role),
      status = coalesce(p_status, status),
      joined_at = case when p_status = 'active' and status <> 'active' then now() else joined_at end
  where business_id = p_business_id and user_id = p_user_id;
end;
$function$;

create or replace function public.manage_business_member(
  p_business_id uuid,
  p_user_id uuid,
  p_role text default null,
  p_status text default null
)
returns void
language sql
set search_path = ''
as $function$
  select private.manage_business_member(p_business_id, p_user_id, p_role, p_status);
$function$;

revoke all on function private.manage_business_member(uuid, uuid, text, text) from public, anon;
grant execute on function private.manage_business_member(uuid, uuid, text, text) to authenticated;
revoke all on function public.manage_business_member(uuid, uuid, text, text) from public, anon;
grant execute on function public.manage_business_member(uuid, uuid, text, text) to authenticated;
