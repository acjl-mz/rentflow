create or replace function private.update_business_settings(
  p_business_id uuid,
  p_name text,
  p_legal_name text,
  p_business_type text,
  p_country_code text,
  p_currency_code text,
  p_timezone text
)
returns public.businesses
language plpgsql
security definer
set search_path = 'pg_catalog'
as $function$
declare
  v_actor uuid := (select auth.uid());
  v_business public.businesses;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not private.has_business_role(p_business_id, array['owner','admin']::text[]) then
    raise exception 'Business permission denied' using errcode = '42501';
  end if;
  if p_name is null or length(btrim(p_name)) < 2 or length(btrim(p_name)) > 160 then
    raise exception 'Invalid business name' using errcode = '22023';
  end if;
  if p_legal_name is not null and length(btrim(p_legal_name)) > 180 then
    raise exception 'Invalid legal name' using errcode = '22023';
  end if;
  if p_business_type not in ('rental_operator','individual_owner') then
    raise exception 'Invalid business type' using errcode = '22023';
  end if;
  if p_country_code !~ '^[A-Z]{2}$' or p_currency_code !~ '^[A-Z]{3}$' then
    raise exception 'Invalid country or currency code' using errcode = '22023';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'Invalid timezone' using errcode = '22023';
  end if;

  update public.businesses
  set name = btrim(p_name),
      legal_name = nullif(btrim(coalesce(p_legal_name,'')), ''),
      business_type = p_business_type,
      country_code = p_country_code,
      currency_code = p_currency_code,
      timezone = p_timezone,
      updated_at = now()
  where id = p_business_id
  returning * into v_business;

  if not found then
    raise exception 'Business not found' using errcode = 'P0002';
  end if;
  return v_business;
end;
$function$;

create or replace function public.update_business_settings(
  p_business_id uuid,
  p_name text,
  p_legal_name text,
  p_business_type text,
  p_country_code text,
  p_currency_code text,
  p_timezone text
)
returns public.businesses
language sql
security invoker
set search_path = ''
as $function$
  select private.update_business_settings(
    p_business_id, p_name, p_legal_name, p_business_type,
    p_country_code, p_currency_code, p_timezone
  );
$function$;

revoke all on function private.update_business_settings(uuid,text,text,text,text,text,text) from public, anon;
grant execute on function private.update_business_settings(uuid,text,text,text,text,text,text) to authenticated;
revoke all on function public.update_business_settings(uuid,text,text,text,text,text,text) from public, anon;
grant execute on function public.update_business_settings(uuid,text,text,text,text,text,text) to authenticated;
