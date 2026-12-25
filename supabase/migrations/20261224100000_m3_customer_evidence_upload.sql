-- M3: append-only evidence submitted by a tenant through an active contract access link.
-- Code-only until the project owner separately authorises remote migration application.
alter table public.rental_inspection_evidence
  alter column uploaded_by drop not null,
  add column customer_access_link_id uuid references public.rental_customer_access_links(id) on delete restrict,
  add constraint rental_inspection_evidence_uploader_check
    check ((uploaded_by is not null and customer_access_link_id is null)
        or (uploaded_by is null and customer_access_link_id is not null));

create or replace function private.get_rental_customer_evidence_upload_context(p_token text,p_inspection_id uuid)
returns jsonb
language plpgsql
security definer
set search_path='pg_catalog'
as $$
declare
  v_link public.rental_customer_access_links%rowtype;
  v_inspection public.rental_vehicle_inspections%rowtype;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' or p_inspection_id is null then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select * into v_link
  from public.rental_customer_access_links
  where token_hash=encode(extensions.digest(p_token,'sha256'),'hex')
    and revoked_at is null and expires_at>now();

  if not found then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select i.* into v_inspection
  from public.rental_vehicle_inspections i
  join public.rental_contracts c on c.id=i.contract_id and c.business_id=i.business_id
  where i.id=p_inspection_id
    and i.contract_id=v_link.contract_id
    and i.business_id=v_link.business_id
    and c.status='issued';

  if not found then
    raise exception 'Inspection not found for this access link' using errcode='P0002';
  end if;

  return jsonb_build_object(
    'business_id',v_link.business_id,
    'contract_id',v_link.contract_id,
    'inspection_id',v_inspection.id
  );
end
$$;

revoke all on function private.get_rental_customer_evidence_upload_context(text,uuid) from public,anon,authenticated;

-- PostgREST exposes public, not the private schema. Keep implementation private
-- and publish narrow SECURITY DEFINER wrappers executable only by service_role.
create or replace function public.get_rental_customer_evidence_upload_context(p_token text,p_inspection_id uuid)
returns jsonb language sql security definer set search_path=''
as $$ select private.get_rental_customer_evidence_upload_context(p_token,p_inspection_id); $$;
revoke all on function public.get_rental_customer_evidence_upload_context(text,uuid) from public,anon,authenticated;
grant execute on function public.get_rental_customer_evidence_upload_context(text,uuid) to service_role;

create or replace function private.register_rental_customer_inspection_evidence(
  p_token text,
  p_inspection_id uuid,
  p_storage_path text,
  p_media_type text,
  p_size bigint,
  p_sha256 text,
  p_caption text default null
)
returns uuid
language plpgsql
security definer
set search_path='pg_catalog'
as $$
declare
  v_link public.rental_customer_access_links%rowtype;
  v_inspection public.rental_vehicle_inspections%rowtype;
  v_id uuid;
  v_prefix text;
  v_filename text;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' or p_inspection_id is null then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select * into v_link
  from public.rental_customer_access_links
  where token_hash=encode(extensions.digest(p_token,'sha256'),'hex')
    and revoked_at is null and expires_at>now();

  if not found then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select i.* into v_inspection
  from public.rental_vehicle_inspections i
  join public.rental_contracts c on c.id=i.contract_id and c.business_id=i.business_id
  where i.id=p_inspection_id
    and i.contract_id=v_link.contract_id
    and i.business_id=v_link.business_id
    and c.status='issued';

  if not found then
    raise exception 'Inspection not found for this access link' using errcode='P0002';
  end if;

  v_prefix:=v_link.business_id::text||'/contracts/'||v_link.contract_id::text||'/inspections/'||v_inspection.id::text||'/customer/';
  if p_storage_path is null or left(p_storage_path,length(v_prefix))<>v_prefix then
    raise exception 'Invalid evidence storage path' using errcode='22023';
  end if;
  v_filename:=substring(p_storage_path from length(v_prefix)+1);
  if v_filename !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png)$'
    or p_media_type not in ('image/jpeg','image/png')
    or p_size not between 1 and 4194304
    or p_sha256 is null or p_sha256 !~ '^[0-9a-f]{64}$'
    or length(coalesce(p_caption,''))>500 then
    raise exception 'Invalid evidence metadata' using errcode='22023';
  end if;

  if not exists (
    select 1 from storage.objects
    where bucket_id='rentflow-vehicle-documents' and name=p_storage_path
  ) then
    raise exception 'Evidence object not found' using errcode='P0002';
  end if;

  insert into public.rental_inspection_evidence(
    business_id,inspection_id,storage_path,media_type,file_size_bytes,sha256,caption,uploaded_by,customer_access_link_id
  ) values (
    v_link.business_id,v_inspection.id,p_storage_path,p_media_type,p_size,p_sha256,nullif(btrim(p_caption),''),null,v_link.id
  ) returning id into v_id;

  insert into public.audit_events(
    business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata
  ) values (
    v_link.business_id,null,'inspection.evidence.customer_uploaded','rental_inspection_evidence',v_id::text,
    jsonb_build_object('inspection_id',v_inspection.id,'media_type',p_media_type,'file_size_bytes',p_size,'sha256',p_sha256),
    jsonb_build_object('source','customer_access_link','access_link_id',v_link.id)
  );

  update public.rental_customer_access_links set last_used_at=now() where id=v_link.id;
  return v_id;
end
$$;

revoke all on function private.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text) from public,anon,authenticated;

create or replace function public.register_rental_customer_inspection_evidence(
  p_token text,p_inspection_id uuid,p_storage_path text,p_media_type text,
  p_size bigint,p_sha256 text,p_caption text default null
)
returns uuid language sql security definer set search_path=''
as $$ select private.register_rental_customer_inspection_evidence($1,$2,$3,$4,$5,$6,$7); $$;
revoke all on function public.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text) from public,anon,authenticated;
grant execute on function public.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text) to service_role;
