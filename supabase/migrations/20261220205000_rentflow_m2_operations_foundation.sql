-- RentFlow M2 — fleet, customers, reservations and availability foundation.
-- Incremental schema only. Do not apply to hosted Supabase until separately authorised.

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  registration_number text not null,
  make text not null,
  model text not null,
  model_year smallint,
  vin text,
  color text,
  category text,
  status text not null default 'available'
    check (status in ('available','reserved','rented','maintenance','inactive')),
  daily_rate numeric(14,2) not null default 0 check (daily_rate >= 0),
  currency_code char(3) not null default 'MZN',
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (business_id, id),
  unique (business_id, registration_number),
  constraint vehicles_registration_check check (length(btrim(registration_number)) between 2 and 32),
  constraint vehicles_make_check check (length(btrim(make)) between 1 and 80),
  constraint vehicles_model_check check (length(btrim(model)) between 1 and 100),
  constraint vehicles_year_check check (model_year is null or model_year between 1950 and 2100)
);

create table public.vehicle_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  vehicle_id uuid not null,
  document_type text not null
    check (document_type in ('registration','insurance','inspection','ownership','authorisation','other')),
  original_filename text not null,
  storage_path text not null,
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0),
  issued_at date,
  expires_at date,
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, vehicle_id)
    references public.vehicles(business_id, id) on delete cascade,
  constraint vehicle_documents_expiry_check check (expires_at is null or issued_at is null or expires_at >= issued_at)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  full_name text not null,
  phone text,
  email text,
  identity_document_type text,
  identity_document_number text,
  address text,
  notes text,
  status text not null default 'active' check (status in ('active','inactive','blocked')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (business_id, id),
  constraint customers_name_check check (length(btrim(full_name)) between 2 and 160),
  constraint customers_email_check check (email is null or length(email) <= 254),
  constraint customers_phone_check check (phone is null or length(phone) <= 40)
);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  vehicle_id uuid not null,
  customer_id uuid not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'pending'
    check (status in ('draft','pending','confirmed','active','completed','cancelled')),
  daily_rate numeric(14,2) not null check (daily_rate >= 0),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  currency_code char(3) not null default 'MZN',
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, vehicle_id)
    references public.vehicles(business_id, id) on delete restrict,
  foreign key (business_id, customer_id)
    references public.customers(business_id, id) on delete restrict,
  constraint reservations_period_check check (end_at > start_at),
  constraint reservations_duration_check check (end_at - start_at <= interval '366 days')
);

create table public.reservation_extensions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  reservation_id uuid not null,
  requested_end_at timestamptz not null,
  status text not null default 'requested'
    check (status in ('requested','approved','rejected','cancelled')),
  reason text,
  decision_note text,
  requested_by uuid not null references auth.users(id) on delete restrict,
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, reservation_id)
    references public.reservations(business_id, id) on delete cascade
);

create index vehicles_business_status_idx on public.vehicles(business_id,status) where archived_at is null;
create index vehicles_business_registration_idx on public.vehicles(business_id,registration_number);
create index vehicle_documents_vehicle_idx on public.vehicle_documents(business_id,vehicle_id,expires_at);
create index customers_business_name_idx on public.customers(business_id,lower(full_name)) where archived_at is null;
create index customers_business_phone_idx on public.customers(business_id,phone) where phone is not null;
create index reservations_business_period_idx on public.reservations(business_id,start_at,end_at);
create index reservations_vehicle_period_idx on public.reservations(vehicle_id,start_at,end_at);
create index reservations_customer_idx on public.reservations(business_id,customer_id,created_at desc);
create index reservation_extensions_reservation_idx on public.reservation_extensions(business_id,reservation_id,created_at desc);

create or replace function private.prevent_reservation_overlap()
returns trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
begin
  if new.status in ('pending','confirmed','active') then
    perform pg_advisory_xact_lock(hashtextextended(new.vehicle_id::text, 0));

    if exists (
      select 1
      from public.reservations r
      where r.vehicle_id = new.vehicle_id
        and r.id is distinct from new.id
        and r.status in ('pending','confirmed','active')
        and tstzrange(r.start_at,r.end_at,'[)') && tstzrange(new.start_at,new.end_at,'[)')
    ) then
      raise exception 'Vehicle is not available for the selected period'
        using errcode = '23P01';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.prevent_reservation_overlap() from public,anon,authenticated;

create trigger vehicles_set_updated_at
before update on public.vehicles
for each row execute function private.set_updated_at();

create trigger vehicle_documents_set_updated_at
before update on public.vehicle_documents
for each row execute function private.set_updated_at();

create trigger customers_set_updated_at
before update on public.customers
for each row execute function private.set_updated_at();

create trigger reservations_set_updated_at
before update on public.reservations
for each row execute function private.set_updated_at();

create trigger reservation_extensions_set_updated_at
before update on public.reservation_extensions
for each row execute function private.set_updated_at();

create trigger reservations_prevent_overlap
before insert or update of vehicle_id,start_at,end_at,status on public.reservations
for each row execute function private.prevent_reservation_overlap();

alter table public.vehicles enable row level security;
alter table public.vehicles force row level security;
alter table public.vehicle_documents enable row level security;
alter table public.vehicle_documents force row level security;
alter table public.customers enable row level security;
alter table public.customers force row level security;
alter table public.reservations enable row level security;
alter table public.reservations force row level security;
alter table public.reservation_extensions enable row level security;
alter table public.reservation_extensions force row level security;

create policy vehicles_select_member on public.vehicles
for select to authenticated
using (private.is_business_member(business_id));

create policy vehicles_insert_operator on public.vehicles
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and private.has_business_role(business_id,array['owner','admin','manager','operations'])
);

create policy vehicles_update_operator on public.vehicles
for update to authenticated
using (private.has_business_role(business_id,array['owner','admin','manager','operations']))
with check (private.has_business_role(business_id,array['owner','admin','manager','operations']));

create policy vehicles_delete_admin on public.vehicles
for delete to authenticated
using (private.has_business_role(business_id,array['owner','admin']));

create policy vehicle_documents_select_member on public.vehicle_documents
for select to authenticated
using (private.is_business_member(business_id));

create policy vehicle_documents_insert_operator on public.vehicle_documents
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and private.has_business_role(business_id,array['owner','admin','manager','operations'])
);

create policy vehicle_documents_update_operator on public.vehicle_documents
for update to authenticated
using (private.has_business_role(business_id,array['owner','admin','manager','operations']))
with check (private.has_business_role(business_id,array['owner','admin','manager','operations']));

create policy vehicle_documents_delete_admin on public.vehicle_documents
for delete to authenticated
using (private.has_business_role(business_id,array['owner','admin']));

create policy customers_select_member on public.customers
for select to authenticated
using (private.is_business_member(business_id));

create policy customers_insert_operator on public.customers
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and private.has_business_role(business_id,array['owner','admin','manager','operations'])
);

create policy customers_update_operator on public.customers
for update to authenticated
using (private.has_business_role(business_id,array['owner','admin','manager','operations']))
with check (private.has_business_role(business_id,array['owner','admin','manager','operations']));

create policy customers_delete_admin on public.customers
for delete to authenticated
using (private.has_business_role(business_id,array['owner','admin']));

create policy reservations_select_member on public.reservations
for select to authenticated
using (private.is_business_member(business_id));

create policy reservations_insert_operator on public.reservations
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and private.has_business_role(business_id,array['owner','admin','manager','operations'])
);

create policy reservations_update_operator on public.reservations
for update to authenticated
using (private.has_business_role(business_id,array['owner','admin','manager','operations']))
with check (private.has_business_role(business_id,array['owner','admin','manager','operations']));

create policy reservations_delete_admin on public.reservations
for delete to authenticated
using (private.has_business_role(business_id,array['owner','admin']));

create policy reservation_extensions_select_member on public.reservation_extensions
for select to authenticated
using (private.is_business_member(business_id));

create policy reservation_extensions_insert_operator on public.reservation_extensions
for insert to authenticated
with check (
  requested_by = (select auth.uid())
  and private.has_business_role(business_id,array['owner','admin','manager','operations'])
);

create policy reservation_extensions_update_operator on public.reservation_extensions
for update to authenticated
using (private.has_business_role(business_id,array['owner','admin','manager','operations']))
with check (private.has_business_role(business_id,array['owner','admin','manager','operations']));

create policy reservation_extensions_delete_admin on public.reservation_extensions
for delete to authenticated
using (private.has_business_role(business_id,array['owner','admin']));

revoke all privileges on table
  public.vehicles,
  public.vehicle_documents,
  public.customers,
  public.reservations,
  public.reservation_extensions
from anon,authenticated;

grant select,insert,update,delete on table
  public.vehicles,
  public.vehicle_documents,
  public.customers,
  public.reservations,
  public.reservation_extensions
to authenticated;
