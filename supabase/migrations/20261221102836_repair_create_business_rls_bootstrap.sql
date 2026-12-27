create or replace function private.create_business(
  p_name text,
  p_legal_name text default null,
  p_business_type text default 'rental_operator'
) returns uuid
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_business_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 2 and 160 then
    raise exception 'Invalid business name' using errcode = '22023';
  end if;
  if p_business_type not in ('individual_owner', 'rental_operator') then
    raise exception 'Invalid business type' using errcode = '22023';
  end if;
  insert into public.businesses(name, legal_name, business_type, created_by)
  values (btrim(p_name), nullif(btrim(p_legal_name), ''), p_business_type, v_user_id)
  returning id into v_business_id;
  return v_business_id;
end;
$$;
revoke all on function private.create_business(text,text,text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.create_business(text,text,text) to authenticated;
create or replace function public.create_business(
  p_name text,
  p_legal_name text default null,
  p_business_type text default 'rental_operator'
) returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_business(p_name, p_legal_name, p_business_type);
$$;
revoke all on function public.create_business(text,text,text) from public, anon;
grant execute on function public.create_business(text,text,text) to authenticated;
