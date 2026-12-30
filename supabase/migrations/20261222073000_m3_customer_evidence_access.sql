-- M3: secure customer access to private inspection evidence.
-- A customer bearer token is the authorisation factor; no Storage path is exposed.
create or replace function private.get_rental_customer_evidence_path(p_token text,p_evidence_id uuid)
returns jsonb
language plpgsql
security definer
set search_path='pg_catalog'
as $$
declare
  v_result jsonb;
begin
  if p_token is null or length(p_token)<32 or p_evidence_id is null then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select jsonb_build_object('bucket',e.storage_bucket,'path',e.storage_path)
    into v_result
  from public.rental_customer_access_links l
  join public.rental_contracts c
    on c.id=l.contract_id and c.business_id=l.business_id
  join public.rental_vehicle_inspections i
    on i.contract_id=c.id and i.business_id=c.business_id
  join public.rental_inspection_evidence e
    on e.inspection_id=i.id and e.business_id=i.business_id
  where l.token_hash=encode(extensions.digest(p_token,'sha256'),'hex')
    and l.revoked_at is null
    and l.expires_at>now()
    and e.id=p_evidence_id;

  if v_result is null then
    raise exception 'Evidence not found or access link expired' using errcode='42501';
  end if;

  update public.rental_customer_access_links
     set last_used_at=now()
   where token_hash=encode(extensions.digest(p_token,'sha256'),'hex')
     and revoked_at is null and expires_at>now();

  return v_result;
end
$$;

create or replace function public.get_rental_customer_evidence_path(p_token text,p_evidence_id uuid)
returns jsonb
language sql
security invoker
set search_path=''
as $$
  select private.get_rental_customer_evidence_path($1,$2);
$$;

revoke all on function private.get_rental_customer_evidence_path(text,uuid) from public,anon,authenticated;
grant execute on function private.get_rental_customer_evidence_path(text,uuid) to anon,authenticated;
revoke all on function public.get_rental_customer_evidence_path(text,uuid) from public;
grant execute on function public.get_rental_customer_evidence_path(text,uuid) to anon,authenticated;
