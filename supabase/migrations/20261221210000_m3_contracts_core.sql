-- M3.1: tenant-scoped rental contracts and immutable issued versions.
create table public.rental_contracts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  reservation_id uuid not null,
  status text not null default 'draft' check (status in ('draft','issued','void')),
  contract_number text not null,
  snapshot jsonb not null,
  issued_at timestamptz,
  current_version integer,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_contracts_reservation_business_fkey
    foreign key (reservation_id,business_id)
    references public.reservations(id,business_id) on delete restrict,
  constraint rental_contracts_business_number_key unique (business_id,contract_number),
  constraint rental_contracts_reservation_unique unique (reservation_id)
);
create index rental_contracts_business_status_created_idx
  on public.rental_contracts(business_id,status,created_at desc);

create table public.rental_contract_versions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  contract_id uuid not null,
  version_number integer not null check (version_number > 0),
  content jsonb not null,
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}
  issued_by uuid not null references auth.users(id) on delete restrict,
  issued_at timestamptz not null default now(),
  constraint rental_contract_versions_contract_business_fkey
    foreign key (contract_id,business_id)
    references public.rental_contracts(id,business_id) on delete restrict,
  constraint rental_contract_versions_number_key unique (contract_id,version_number),
  constraint rental_contract_versions_contract_version_key unique (id,contract_id,business_id)
);
create index rental_contract_versions_business_issued_idx
  on public.rental_contract_versions(business_id,issued_at desc);

alter table public.rental_contracts enable row level security;
alter table public.rental_contracts force row level security;
alter table public.rental_contract_versions enable row level security;
alter table public.rental_contract_versions force row level security;

create policy rental_contracts_member_select on public.rental_contracts
  for select to authenticated using (private.is_business_member(business_id));
create policy rental_contract_versions_member_select on public.rental_contract_versions
  for select to authenticated using (private.is_business_member(business_id));

revoke all privileges on table public.rental_contracts, public.rental_contract_versions from public,anon,authenticated;
grant select on public.rental_contracts, public.rental_contract_versions to authenticated;

create or replace function private.create_rental_contract(p_business_id uuid,p_reservation_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_res public.reservations%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_customer public.customers%rowtype;
  v_contract_id uuid;
  v_number text;
  v_snapshot jsonb;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  select * into v_res from public.reservations
    where id=p_reservation_id and business_id=p_business_id for update;
  if not found then raise exception 'Reservation not found' using errcode='P0002'; end if;
  if v_res.status not in ('pending','confirmed') then
    raise exception 'Only pending or confirmed reservations can create a contract' using errcode='22023';
  end if;
  if exists(select 1 from public.rental_contracts where reservation_id=p_reservation_id) then
    raise exception 'A contract already exists for this reservation' using errcode='23505';
  end if;
  select * into v_vehicle from public.vehicles where id=v_res.vehicle_id and business_id=p_business_id;
  if not found then raise exception 'Vehicle not found' using errcode='P0002'; end if;
  if v_res.customer_id is not null then
    select * into v_customer from public.customers where id=v_res.customer_id and business_id=p_business_id;
  end if;
  v_number := 'RF-' || to_char(now() at time zone 'UTC','YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  v_snapshot := jsonb_build_object(
    'business_id',p_business_id,'reservation_id',v_res.id,'vehicle',jsonb_build_object(
      'registration_number',v_vehicle.registration_number,'make',v_vehicle.make,'model',v_vehicle.model,
      'manufacture_year',v_vehicle.manufacture_year,'color',v_vehicle.color),
    'customer',case when v_res.customer_id is null then null else jsonb_build_object(
      'full_name',v_customer.full_name,'phone',v_customer.phone,'email',v_customer.email,
      'document_type',v_customer.document_type,'document_number',v_customer.document_number) end,
    'period',jsonb_build_object('start_at',v_res.start_at,'end_at',v_res.end_at),
    'financial',jsonb_build_object('daily_rate',v_res.daily_rate_snapshot,'billable_days',v_res.billable_days,
      'total_amount',v_res.total_amount,'currency_code',v_res.currency_code),
    'created_at',now(),'legal_status','draft_not_yet_accepted'
  );
  insert into public.rental_contracts(business_id,reservation_id,contract_number,snapshot,created_by)
    values(p_business_id,p_reservation_id,v_number,v_snapshot,v_user) returning id into v_contract_id;
  return v_contract_id;
end $$;

create or replace function public.create_rental_contract(p_business_id uuid,p_reservation_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_contract(p_business_id,p_reservation_id); $$;
revoke all on function private.create_rental_contract(uuid,uuid) from public,anon,authenticated;
grant execute on function private.create_rental_contract(uuid,uuid) to authenticated;
revoke all on function public.create_rental_contract(uuid,uuid) from public,anon;
grant execute on function public.create_rental_contract(uuid,uuid) to authenticated;

create or replace function private.issue_rental_contract(p_contract_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_contract public.rental_contracts%rowtype;
  v_version_id uuid;
  v_next integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_contract from public.rental_contracts where id=p_contract_id for update;
  if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if v_contract.status <> 'draft' then
    raise exception 'Only draft contracts can be issued' using errcode='22023';
  end if;
  v_next := coalesce(v_contract.current_version,0)+1;
  insert into public.rental_contract_versions(business_id,contract_id,version_number,content,content_hash,issued_by)
    values(v_contract.business_id,v_contract.id,v_next,v_contract.snapshot,encode(extensions.digest(v_contract.snapshot::text,'sha256'),'hex'),v_user)
    returning id into v_version_id;
  update public.rental_contracts set status='issued',issued_at=now(),current_version=v_next
    where id=v_contract.id;
  return v_version_id;
end $$;
create or replace function public.issue_rental_contract(p_contract_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.issue_rental_contract(p_contract_id); $$;
revoke all on function private.issue_rental_contract(uuid) from public,anon,authenticated;
grant execute on function private.issue_rental_contract(uuid) to authenticated;
revoke all on function public.issue_rental_contract(uuid) from public,anon;
grant execute on function public.issue_rental_contract(uuid) to authenticated;

create trigger rental_contracts_set_updated_at before update on public.rental_contracts
  for each row execute function private.set_updated_at();
create trigger rental_contracts_audit after insert or update on public.rental_contracts
  for each row execute function private.audit_operational_record();

-- Issued versions are append-only: authenticated users receive SELECT only.
),
  issued_by uuid not null references auth.users(id) on delete restrict,
  issued_at timestamptz not null default now(),
  constraint rental_contract_versions_contract_business_fkey
    foreign key (contract_id,business_id)
    references public.rental_contracts(id,business_id) on delete restrict,
  constraint rental_contract_versions_number_key unique (contract_id,version_number),
  constraint rental_contract_versions_contract_version_key unique (id,contract_id,business_id)
);
create index rental_contract_versions_business_issued_idx
  on public.rental_contract_versions(business_id,issued_at desc);

alter table public.rental_contracts enable row level security;
alter table public.rental_contracts force row level security;
alter table public.rental_contract_versions enable row level security;
alter table public.rental_contract_versions force row level security;

create policy rental_contracts_member_select on public.rental_contracts
  for select to authenticated using (private.is_business_member(business_id));
create policy rental_contract_versions_member_select on public.rental_contract_versions
  for select to authenticated using (private.is_business_member(business_id));

revoke all privileges on table public.rental_contracts, public.rental_contract_versions from public,anon,authenticated;
grant select on public.rental_contracts, public.rental_contract_versions to authenticated;

create or replace function private.create_rental_contract(p_business_id uuid,p_reservation_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_res public.reservations%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_customer public.customers%rowtype;
  v_contract_id uuid;
  v_number text;
  v_snapshot jsonb;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  select * into v_res from public.reservations
    where id=p_reservation_id and business_id=p_business_id for update;
  if not found then raise exception 'Reservation not found' using errcode='P0002'; end if;
  if v_res.status not in ('pending','confirmed') then
    raise exception 'Only pending or confirmed reservations can create a contract' using errcode='22023';
  end if;
  if exists(select 1 from public.rental_contracts where reservation_id=p_reservation_id) then
    raise exception 'A contract already exists for this reservation' using errcode='23505';
  end if;
  select * into v_vehicle from public.vehicles where id=v_res.vehicle_id and business_id=p_business_id;
  if not found then raise exception 'Vehicle not found' using errcode='P0002'; end if;
  if v_res.customer_id is not null then
    select * into v_customer from public.customers where id=v_res.customer_id and business_id=p_business_id;
  end if;
  v_number := 'RF-' || to_char(now() at time zone 'UTC','YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  v_snapshot := jsonb_build_object(
    'business_id',p_business_id,'reservation_id',v_res.id,'vehicle',jsonb_build_object(
      'registration_number',v_vehicle.registration_number,'make',v_vehicle.make,'model',v_vehicle.model,
      'manufacture_year',v_vehicle.manufacture_year,'color',v_vehicle.color),
    'customer',case when v_res.customer_id is null then null else jsonb_build_object(
      'full_name',v_customer.full_name,'phone',v_customer.phone,'email',v_customer.email,
      'document_type',v_customer.document_type,'document_number',v_customer.document_number) end,
    'period',jsonb_build_object('start_at',v_res.start_at,'end_at',v_res.end_at),
    'financial',jsonb_build_object('daily_rate',v_res.daily_rate_snapshot,'billable_days',v_res.billable_days,
      'total_amount',v_res.total_amount,'currency_code',v_res.currency_code),
    'created_at',now(),'legal_status','draft_not_yet_accepted'
  );
  insert into public.rental_contracts(business_id,reservation_id,contract_number,snapshot,created_by)
    values(p_business_id,p_reservation_id,v_number,v_snapshot,v_user) returning id into v_contract_id;
  return v_contract_id;
end $$;

create or replace function public.create_rental_contract(p_business_id uuid,p_reservation_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_contract(p_business_id,p_reservation_id); $$;
revoke all on function private.create_rental_contract(uuid,uuid) from public,anon,authenticated;
grant execute on function private.create_rental_contract(uuid,uuid) to authenticated;
revoke all on function public.create_rental_contract(uuid,uuid) from public,anon;
grant execute on function public.create_rental_contract(uuid,uuid) to authenticated;

create or replace function private.issue_rental_contract(p_contract_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_contract public.rental_contracts%rowtype;
  v_version_id uuid;
  v_next integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_contract from public.rental_contracts where id=p_contract_id for update;
  if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if v_contract.status <> 'draft' then
    raise exception 'Only draft contracts can be issued' using errcode='22023';
  end if;
  v_next := coalesce(v_contract.current_version,0)+1;
  insert into public.rental_contract_versions(business_id,contract_id,version_number,content,content_hash,issued_by)
    values(v_contract.business_id,v_contract.id,v_next,v_contract.snapshot,md5(v_contract.snapshot::text),v_user)
    returning id into v_version_id;
  update public.rental_contracts set status='issued',issued_at=now(),current_version=v_next
    where id=v_contract.id;
  return v_version_id;
end $$;
create or replace function public.issue_rental_contract(p_contract_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.issue_rental_contract(p_contract_id); $$;
revoke all on function private.issue_rental_contract(uuid) from public,anon,authenticated;
grant execute on function private.issue_rental_contract(uuid) to authenticated;
revoke all on function public.issue_rental_contract(uuid) from public,anon;
grant execute on function public.issue_rental_contract(uuid) to authenticated;

create trigger rental_contracts_set_updated_at before update on public.rental_contracts
  for each row execute function private.set_updated_at();
create trigger rental_contracts_audit after insert or update on public.rental_contracts
  for each row execute function private.audit_operational_record();

-- Issued versions are append-only: authenticated users receive SELECT only.
,
  issued_by uuid not null references auth.users(id) on delete restrict,
  issued_at timestamptz not null default now(),
  constraint rental_contract_versions_contract_business_fkey
    foreign key (contract_id,business_id)
    references public.rental_contracts(id,business_id) on delete restrict,
  constraint rental_contract_versions_number_key unique (contract_id,version_number),
  constraint rental_contract_versions_contract_version_key unique (id,contract_id,business_id)
);
create index rental_contract_versions_business_issued_idx
  on public.rental_contract_versions(business_id,issued_at desc);

alter table public.rental_contracts enable row level security;
alter table public.rental_contracts force row level security;
alter table public.rental_contract_versions enable row level security;
alter table public.rental_contract_versions force row level security;

create policy rental_contracts_member_select on public.rental_contracts
  for select to authenticated using (private.is_business_member(business_id));
create policy rental_contract_versions_member_select on public.rental_contract_versions
  for select to authenticated using (private.is_business_member(business_id));

revoke all privileges on table public.rental_contracts, public.rental_contract_versions from public,anon,authenticated;
grant select on public.rental_contracts, public.rental_contract_versions to authenticated;

create or replace function private.create_rental_contract(p_business_id uuid,p_reservation_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_res public.reservations%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_customer public.customers%rowtype;
  v_contract_id uuid;
  v_number text;
  v_snapshot jsonb;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  select * into v_res from public.reservations
    where id=p_reservation_id and business_id=p_business_id for update;
  if not found then raise exception 'Reservation not found' using errcode='P0002'; end if;
  if v_res.status not in ('pending','confirmed') then
    raise exception 'Only pending or confirmed reservations can create a contract' using errcode='22023';
  end if;
  if exists(select 1 from public.rental_contracts where reservation_id=p_reservation_id) then
    raise exception 'A contract already exists for this reservation' using errcode='23505';
  end if;
  select * into v_vehicle from public.vehicles where id=v_res.vehicle_id and business_id=p_business_id;
  if not found then raise exception 'Vehicle not found' using errcode='P0002'; end if;
  if v_res.customer_id is not null then
    select * into v_customer from public.customers where id=v_res.customer_id and business_id=p_business_id;
  end if;
  v_number := 'RF-' || to_char(now() at time zone 'UTC','YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  v_snapshot := jsonb_build_object(
    'business_id',p_business_id,'reservation_id',v_res.id,'vehicle',jsonb_build_object(
      'registration_number',v_vehicle.registration_number,'make',v_vehicle.make,'model',v_vehicle.model,
      'manufacture_year',v_vehicle.manufacture_year,'color',v_vehicle.color),
    'customer',case when v_res.customer_id is null then null else jsonb_build_object(
      'full_name',v_customer.full_name,'phone',v_customer.phone,'email',v_customer.email,
      'document_type',v_customer.document_type,'document_number',v_customer.document_number) end,
    'period',jsonb_build_object('start_at',v_res.start_at,'end_at',v_res.end_at),
    'financial',jsonb_build_object('daily_rate',v_res.daily_rate_snapshot,'billable_days',v_res.billable_days,
      'total_amount',v_res.total_amount,'currency_code',v_res.currency_code),
    'created_at',now(),'legal_status','draft_not_yet_accepted'
  );
  insert into public.rental_contracts(business_id,reservation_id,contract_number,snapshot,created_by)
    values(p_business_id,p_reservation_id,v_number,v_snapshot,v_user) returning id into v_contract_id;
  return v_contract_id;
end $$;

create or replace function public.create_rental_contract(p_business_id uuid,p_reservation_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_contract(p_business_id,p_reservation_id); $$;
revoke all on function private.create_rental_contract(uuid,uuid) from public,anon,authenticated;
grant execute on function private.create_rental_contract(uuid,uuid) to authenticated;
revoke all on function public.create_rental_contract(uuid,uuid) from public,anon;
grant execute on function public.create_rental_contract(uuid,uuid) to authenticated;

create or replace function private.issue_rental_contract(p_contract_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_contract public.rental_contracts%rowtype;
  v_version_id uuid;
  v_next integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_contract from public.rental_contracts where id=p_contract_id for update;
  if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if v_contract.status <> 'draft' then
    raise exception 'Only draft contracts can be issued' using errcode='22023';
  end if;
  v_next := coalesce(v_contract.current_version,0)+1;
  insert into public.rental_contract_versions(business_id,contract_id,version_number,content,content_hash,issued_by)
    values(v_contract.business_id,v_contract.id,v_next,v_contract.snapshot,encode(extensions.digest(v_contract.snapshot::text,'sha256'),'hex'),v_user)
    returning id into v_version_id;
  update public.rental_contracts set status='issued',issued_at=now(),current_version=v_next
    where id=v_contract.id;
  return v_version_id;
end $$;
create or replace function public.issue_rental_contract(p_contract_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.issue_rental_contract(p_contract_id); $$;
revoke all on function private.issue_rental_contract(uuid) from public,anon,authenticated;
grant execute on function private.issue_rental_contract(uuid) to authenticated;
revoke all on function public.issue_rental_contract(uuid) from public,anon;
grant execute on function public.issue_rental_contract(uuid) to authenticated;

create trigger rental_contracts_set_updated_at before update on public.rental_contracts
  for each row execute function private.set_updated_at();
create trigger rental_contracts_audit after insert or update on public.rental_contracts
  for each row execute function private.audit_operational_record();

-- Issued versions are append-only: authenticated users receive SELECT only.
),
  issued_by uuid not null references auth.users(id) on delete restrict,
  issued_at timestamptz not null default now(),
  constraint rental_contract_versions_contract_business_fkey
    foreign key (contract_id,business_id)
    references public.rental_contracts(id,business_id) on delete restrict,
  constraint rental_contract_versions_number_key unique (contract_id,version_number),
  constraint rental_contract_versions_contract_version_key unique (id,contract_id,business_id)
);
create index rental_contract_versions_business_issued_idx
  on public.rental_contract_versions(business_id,issued_at desc);

alter table public.rental_contracts enable row level security;
alter table public.rental_contracts force row level security;
alter table public.rental_contract_versions enable row level security;
alter table public.rental_contract_versions force row level security;

create policy rental_contracts_member_select on public.rental_contracts
  for select to authenticated using (private.is_business_member(business_id));
create policy rental_contract_versions_member_select on public.rental_contract_versions
  for select to authenticated using (private.is_business_member(business_id));

revoke all privileges on table public.rental_contracts, public.rental_contract_versions from public,anon,authenticated;
grant select on public.rental_contracts, public.rental_contract_versions to authenticated;

create or replace function private.create_rental_contract(p_business_id uuid,p_reservation_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_res public.reservations%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_customer public.customers%rowtype;
  v_contract_id uuid;
  v_number text;
  v_snapshot jsonb;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  select * into v_res from public.reservations
    where id=p_reservation_id and business_id=p_business_id for update;
  if not found then raise exception 'Reservation not found' using errcode='P0002'; end if;
  if v_res.status not in ('pending','confirmed') then
    raise exception 'Only pending or confirmed reservations can create a contract' using errcode='22023';
  end if;
  if exists(select 1 from public.rental_contracts where reservation_id=p_reservation_id) then
    raise exception 'A contract already exists for this reservation' using errcode='23505';
  end if;
  select * into v_vehicle from public.vehicles where id=v_res.vehicle_id and business_id=p_business_id;
  if not found then raise exception 'Vehicle not found' using errcode='P0002'; end if;
  if v_res.customer_id is not null then
    select * into v_customer from public.customers where id=v_res.customer_id and business_id=p_business_id;
  end if;
  v_number := 'RF-' || to_char(now() at time zone 'UTC','YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  v_snapshot := jsonb_build_object(
    'business_id',p_business_id,'reservation_id',v_res.id,'vehicle',jsonb_build_object(
      'registration_number',v_vehicle.registration_number,'make',v_vehicle.make,'model',v_vehicle.model,
      'manufacture_year',v_vehicle.manufacture_year,'color',v_vehicle.color),
    'customer',case when v_res.customer_id is null then null else jsonb_build_object(
      'full_name',v_customer.full_name,'phone',v_customer.phone,'email',v_customer.email,
      'document_type',v_customer.document_type,'document_number',v_customer.document_number) end,
    'period',jsonb_build_object('start_at',v_res.start_at,'end_at',v_res.end_at),
    'financial',jsonb_build_object('daily_rate',v_res.daily_rate_snapshot,'billable_days',v_res.billable_days,
      'total_amount',v_res.total_amount,'currency_code',v_res.currency_code),
    'created_at',now(),'legal_status','draft_not_yet_accepted'
  );
  insert into public.rental_contracts(business_id,reservation_id,contract_number,snapshot,created_by)
    values(p_business_id,p_reservation_id,v_number,v_snapshot,v_user) returning id into v_contract_id;
  return v_contract_id;
end $$;

create or replace function public.create_rental_contract(p_business_id uuid,p_reservation_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_contract(p_business_id,p_reservation_id); $$;
revoke all on function private.create_rental_contract(uuid,uuid) from public,anon,authenticated;
grant execute on function private.create_rental_contract(uuid,uuid) to authenticated;
revoke all on function public.create_rental_contract(uuid,uuid) from public,anon;
grant execute on function public.create_rental_contract(uuid,uuid) to authenticated;

create or replace function private.issue_rental_contract(p_contract_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_contract public.rental_contracts%rowtype;
  v_version_id uuid;
  v_next integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_contract from public.rental_contracts where id=p_contract_id for update;
  if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if v_contract.status <> 'draft' then
    raise exception 'Only draft contracts can be issued' using errcode='22023';
  end if;
  v_next := coalesce(v_contract.current_version,0)+1;
  insert into public.rental_contract_versions(business_id,contract_id,version_number,content,content_hash,issued_by)
    values(v_contract.business_id,v_contract.id,v_next,v_contract.snapshot,md5(v_contract.snapshot::text),v_user)
    returning id into v_version_id;
  update public.rental_contracts set status='issued',issued_at=now(),current_version=v_next
    where id=v_contract.id;
  return v_version_id;
end $$;
create or replace function public.issue_rental_contract(p_contract_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.issue_rental_contract(p_contract_id); $$;
revoke all on function private.issue_rental_contract(uuid) from public,anon,authenticated;
grant execute on function private.issue_rental_contract(uuid) to authenticated;
revoke all on function public.issue_rental_contract(uuid) from public,anon;
grant execute on function public.issue_rental_contract(uuid) to authenticated;

create trigger rental_contracts_set_updated_at before update on public.rental_contracts
  for each row execute function private.set_updated_at();
create trigger rental_contracts_audit after insert or update on public.rental_contracts
  for each row execute function private.audit_operational_record();

-- Issued versions are append-only: authenticated users receive SELECT only.
