-- M2 additive extension based on the live PostgreSQL catalog inspected 2026-12-21.
-- This migration is committed to the work branch only; it has NOT been applied remotely.

create unique index if not exists vehicles_id_business_id_uidx
  on public.vehicles(id, business_id);
create unique index if not exists reservations_id_business_id_uidx
  on public.reservations(id, business_id);

create table if not exists public.vehicle_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  vehicle_id uuid not null,
  document_type text not null check (document_type in ('registration','insurance','inspection','ownership','authorisation','other')),
  original_filename text not null check (length(btrim(original_filename)) between 1 and 180),
  object_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  expires_at date,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicle_documents_vehicle_business_fkey
    foreign key (vehicle_id,business_id)
    references public.vehicles(id,business_id) on delete cascade
);

create index if not exists vehicle_documents_business_vehicle_idx
  on public.vehicle_documents(business_id,vehicle_id,created_at desc);
create index if not exists vehicle_documents_expiry_idx
  on public.vehicle_documents(business_id,expires_at) where expires_at is not null;

create table if not exists public.reservation_extensions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  reservation_id uuid not null,
  requested_end_at timestamptz not null,
  reason text check (reason is null or length(reason) <= 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  requested_by uuid not null references auth.users(id) on delete restrict,
  decided_by uuid references auth.users(id) on delete set null,
  decision_note text check (decision_note is null or length(decision_note) <= 1000),
  decided_at timestamptz,
  additional_days integer check (additional_days is null or additional_days >= 0),
  additional_amount numeric(14,2) check (additional_amount is null or additional_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reservation_extensions_reservation_business_fkey
    foreign key (reservation_id,business_id)
    references public.reservations(id,business_id) on delete cascade
);

create index if not exists reservation_extensions_business_status_idx
  on public.reservation_extensions(business_id,status,created_at desc);
create index if not exists reservation_extensions_reservation_idx
  on public.reservation_extensions(reservation_id,created_at desc);
create unique index if not exists reservation_extensions_one_pending_per_reservation_uidx
  on public.reservation_extensions(reservation_id) where status='pending';

alter table public.vehicle_documents enable row level security;
alter table public.vehicle_documents force row level security;
alter table public.reservation_extensions enable row level security;
alter table public.reservation_extensions force row level security;

drop policy if exists vehicle_documents_member_select on public.vehicle_documents;
create policy vehicle_documents_member_select on public.vehicle_documents
  for select to authenticated
  using (private.is_business_member(business_id));
drop policy if exists vehicle_documents_operator_insert on public.vehicle_documents;
create policy vehicle_documents_operator_insert on public.vehicle_documents
  for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and private.has_business_role(business_id,array['owner','admin','manager','operations'])
  );
drop policy if exists vehicle_documents_admin_delete on public.vehicle_documents;
create policy vehicle_documents_admin_delete on public.vehicle_documents
  for delete to authenticated
  using (private.has_business_role(business_id,array['owner','admin']));

drop policy if exists reservation_extensions_member_select on public.reservation_extensions;
create policy reservation_extensions_member_select on public.reservation_extensions
  for select to authenticated
  using (private.is_business_member(business_id));
drop policy if exists reservation_extensions_operator_insert on public.reservation_extensions;
create policy reservation_extensions_operator_insert on public.reservation_extensions
  for insert to authenticated
  with check (
    requested_by = (select auth.uid())
    and private.has_business_role(business_id,array['owner','admin','manager','operations'])
  );

revoke all privileges on table public.vehicle_documents, public.reservation_extensions from anon, authenticated;
grant select,insert,delete on table public.vehicle_documents to authenticated;
grant select,insert on table public.reservation_extensions to authenticated;

drop trigger if exists vehicle_documents_set_updated_at on public.vehicle_documents;
create trigger vehicle_documents_set_updated_at before update on public.vehicle_documents
  for each row execute function private.set_updated_at();
drop trigger if exists vehicle_documents_audit on public.vehicle_documents;
create trigger vehicle_documents_audit after insert or update or delete on public.vehicle_documents
  for each row execute function private.audit_operational_record();
drop trigger if exists reservation_extensions_set_updated_at on public.reservation_extensions;
create trigger reservation_extensions_set_updated_at before update on public.reservation_extensions
  for each row execute function private.set_updated_at();
drop trigger if exists reservation_extensions_audit on public.reservation_extensions;
create trigger reservation_extensions_audit after insert or update or delete on public.reservation_extensions
  for each row execute function private.audit_operational_record();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('rentflow-vehicle-documents','rentflow-vehicle-documents',false,10485760,
  array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set
  public=false,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists rentflow_vehicle_documents_select on storage.objects;
create policy rentflow_vehicle_documents_select on storage.objects
  for select to authenticated
  using (
    bucket_id='rentflow-vehicle-documents'
    and exists (
      select 1 from public.vehicles v
      where v.id::text=split_part(name,'/',2)
        and v.business_id::text=split_part(name,'/',1)
        and private.is_business_member(v.business_id)
    )
  );
drop policy if exists rentflow_vehicle_documents_insert on storage.objects;
create policy rentflow_vehicle_documents_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id='rentflow-vehicle-documents'
    and exists (
      select 1 from public.vehicles v
      where v.id::text=split_part(name,'/',2)
        and v.business_id::text=split_part(name,'/',1)
        and private.has_business_role(v.business_id,array['owner','admin','manager','operations'])
    )
  );
drop policy if exists rentflow_vehicle_documents_delete on storage.objects;
create policy rentflow_vehicle_documents_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id='rentflow-vehicle-documents'
    and exists (
      select 1 from public.vehicles v
      where v.id::text=split_part(name,'/',2)
        and v.business_id::text=split_part(name,'/',1)
        and private.has_business_role(v.business_id,array['owner','admin'])
    )
  );

create or replace function private.decide_reservation_extension(
  p_extension_id uuid,
  p_decision text,
  p_decision_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_extension public.reservation_extensions%rowtype;
  v_reservation public.reservations%rowtype;
  v_days integer;
  v_amount numeric(14,2);
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='28000';
  end if;
  if p_decision is null or p_decision not in ('approve','reject') then
    raise exception 'Invalid extension decision' using errcode='22023';
  end if;
  select * into v_extension
  from public.reservation_extensions
  where id=p_extension_id
  for update;
  if not found then
    raise exception 'Extension request not found' using errcode='P0002';
  end if;
  if not private.has_business_role(v_extension.business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if v_extension.status <> 'pending' then
    raise exception 'Extension request has already been decided' using errcode='40001';
  end if;

  if p_decision='reject' then
    update public.reservation_extensions
      set status='rejected', decided_by=v_user_id, decided_at=now(),
          decision_note=nullif(left(btrim(p_decision_note),1000),'')
      where id=p_extension_id;
    return p_extension_id;
  end if;

  select * into v_reservation
  from public.reservations
  where id=v_extension.reservation_id and business_id=v_extension.business_id
  for update;
  if not found then
    raise exception 'Reservation not found' using errcode='P0002';
  end if;
  if v_reservation.status <> 'confirmed' then
    raise exception 'Only confirmed reservations can be extended' using errcode='22023';
  end if;
  if v_extension.requested_end_at <= v_reservation.end_at then
    raise exception 'Requested end must be later than the current end' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_reservation.vehicle_id::text,0));
  if exists (
    select 1 from public.reservations r
    where r.business_id=v_reservation.business_id
      and r.vehicle_id=v_reservation.vehicle_id
      and r.id<>v_reservation.id
      and r.status in ('pending','confirmed')
      and r.start_at<v_extension.requested_end_at
      and r.end_at>v_reservation.start_at
  ) then
    raise exception 'Vehicle already has a reservation in the requested extension period'
      using errcode='23P01';
  end if;

  v_days:=greatest(1,ceil(extract(epoch from (v_extension.requested_end_at-v_reservation.start_at))/86400.0)::integer);
  v_amount:=round(v_reservation.daily_rate_snapshot*v_days,2);
  update public.reservations
    set end_at=v_extension.requested_end_at,
        billable_days=v_days,
        total_amount=v_amount
    where id=v_reservation.id and business_id=v_reservation.business_id;
  update public.reservation_extensions
    set status='approved', decided_by=v_user_id, decided_at=now(),
        decision_note=nullif(left(btrim(p_decision_note),1000),''),
        additional_days=v_days-v_reservation.billable_days,
        additional_amount=greatest(0,v_amount-v_reservation.total_amount)
    where id=p_extension_id;
  return p_extension_id;
end;
$$;

revoke all on function private.decide_reservation_extension(uuid,text,text) from public,anon,authenticated;
grant execute on function private.decide_reservation_extension(uuid,text,text) to authenticated;

create or replace function public.decide_reservation_extension(
  p_extension_id uuid,
  p_decision text,
  p_decision_note text default null
)
returns uuid
language sql
set search_path = ''
as $$
  select private.decide_reservation_extension(p_extension_id,p_decision,p_decision_note);
$$;
revoke all on function public.decide_reservation_extension(uuid,text,text) from public,anon;
grant execute on function public.decide_reservation_extension(uuid,text,text) to authenticated;
