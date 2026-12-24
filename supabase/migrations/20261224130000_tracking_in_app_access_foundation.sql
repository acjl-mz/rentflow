-- RentFlow tracking in-app access foundation.
-- Additive only. This migration is not applied to any hosted Supabase environment.
-- Provider contracts remain offline between the lessor and the tracking provider.
-- RentFlow charges only for in-app access, not for the provider's GPS service.

create table if not exists public.tracking_partners (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9][a-z0-9_-]{1,63}$'),
  display_name text not null check (length(btrim(display_name)) between 2 and 160),
  status text not null default 'inactive' check (status in ('active','suspended','inactive')),
  integration_status text not null default 'not_configured'
    check (integration_status in ('not_configured','sandbox','production','disabled')),
  public_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tracking_access_products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('per_rental','monthly_fulltime','annual_fulltime')),
  display_name text not null,
  duration_months integer,
  duration_days integer,
  price numeric(14,2) not null check (price >= 0),
  currency_code text not null default 'MZN' check (currency_code = 'MZN'),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tracking_access_product_duration_check check (
    (code = 'per_rental' and duration_months is null and duration_days is null)
    or (code = 'monthly_fulltime' and duration_months = 1 and duration_days is null)
    or (code = 'annual_fulltime' and duration_months = 12 and duration_days is null)
  )
);

create table if not exists public.vehicle_tracking_connections (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  vehicle_id uuid not null,
  partner_id uuid not null references public.tracking_partners(id) on delete restrict,
  external_vehicle_reference text not null check (length(btrim(external_vehicle_reference)) between 1 and 200),
  provider_contract_reference text,
  connection_status text not null default 'pending_verification'
    check (connection_status in ('pending_verification','active','connection_error','suspended','revoked')),
  owner_authorized_at timestamptz,
  partner_verified_at timestamptz,
  last_synced_at timestamptz,
  last_sync_status text not null default 'stale'
    check (last_sync_status in ('healthy','stale','offline','error')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicle_tracking_vehicle_business_fkey
    foreign key (vehicle_id,business_id) references public.vehicles(id,business_id) on delete cascade,
  constraint vehicle_tracking_connection_vehicle_partner_key unique (business_id,vehicle_id,partner_id),
  constraint vehicle_tracking_connection_id_business_key unique (id,business_id)
);

create table if not exists public.tracking_partner_commission_agreements (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.tracking_partners(id) on delete restrict,
  agreement_reference text not null,
  status text not null default 'draft' check (status in ('draft','active','suspended','expired','terminated')),
  conversion_commission_type text check (conversion_commission_type in ('fixed','percentage')),
  conversion_commission_value numeric(14,4) check (conversion_commission_value >= 0),
  recurring_commission_type text check (recurring_commission_type in ('fixed','percentage')),
  recurring_commission_value numeric(14,4) check (recurring_commission_value >= 0),
  currency_code text not null default 'MZN' check (currency_code='MZN'),
  attribution_window_days integer not null default 90 check (attribution_window_days between 1 and 730),
  effective_from date not null,
  effective_until date,
  signed_at timestamptz,
  document_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tracking_partner_commission_dates_check check (effective_until is null or effective_until >= effective_from),
  constraint tracking_partner_commission_conversion_pair_check check (
    (conversion_commission_type is null and conversion_commission_value is null)
    or (conversion_commission_type is not null and conversion_commission_value is not null)
  ),
  constraint tracking_partner_commission_recurring_pair_check check (
    (recurring_commission_type is null and recurring_commission_value is null)
    or (recurring_commission_type is not null and recurring_commission_value is not null)
  )
);

create table if not exists public.tracking_partner_referrals (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  partner_id uuid not null references public.tracking_partners(id) on delete restrict,
  commission_agreement_id uuid references public.tracking_partner_commission_agreements(id) on delete restrict,
  attribution_code text not null unique,
  status text not null default 'referred'
    check (status in ('referred','qualified','contract_confirmed','commission_due','commission_paid','rejected','expired')),
  referred_at timestamptz not null default now(),
  qualified_at timestamptz,
  provider_contract_confirmed_at timestamptz,
  provider_contract_reference text,
  provider_contract_value numeric(14,2) check (provider_contract_value >= 0),
  currency_code text not null default 'MZN' check (currency_code='MZN'),
  conversion_commission_amount numeric(14,2) check (conversion_commission_amount >= 0),
  recurring_commission_amount numeric(14,2) check (recurring_commission_amount >= 0),
  commission_due_at timestamptz,
  commission_paid_at timestamptz,
  settlement_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vehicle_tracking_access (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null references public.tracking_access_products(id) on delete restrict,
  rental_contract_id uuid,
  access_mode text not null check (access_mode in ('per_rental','monthly_fulltime','annual_fulltime')),
  status text not null default 'pending_payment'
    check (status in ('pending_payment','active','expired','suspended','revoked','payment_failed')),
  starts_at timestamptz,
  ends_at timestamptz,
  fee_amount numeric(14,2) not null check (fee_amount >= 0),
  currency_code text not null default 'MZN' check (currency_code='MZN'),
  payment_reference text,
  payment_confirmed_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicle_tracking_access_contract_business_fkey
    foreign key (rental_contract_id,business_id) references public.rental_contracts(id,business_id) on delete restrict,
  constraint vehicle_tracking_access_mode_contract_check check (
    (access_mode='per_rental' and rental_contract_id is not null)
    or (access_mode in ('monthly_fulltime','annual_fulltime') and rental_contract_id is null)
  ),
  constraint vehicle_tracking_access_window_check check (
    ends_at is null or starts_at is null or ends_at > starts_at
  ),
  constraint vehicle_tracking_access_payment_check check (
    (status='active' and payment_confirmed_at is not null) or status <> 'active'
  )
);

create index if not exists tracking_partners_active_idx
  on public.tracking_partners(status,display_name);
create index if not exists vehicle_tracking_connections_business_vehicle_idx
  on public.vehicle_tracking_connections(business_id,vehicle_id,connection_status);
create index if not exists vehicle_tracking_access_business_status_idx
  on public.vehicle_tracking_access(business_id,status,ends_at desc);
create index if not exists tracking_partner_referrals_partner_status_idx
  on public.tracking_partner_referrals(partner_id,status,referred_at desc);
create index if not exists tracking_partner_referrals_business_idx
  on public.tracking_partner_referrals(business_id,referred_at desc);
create unique index if not exists vehicle_tracking_access_one_active_rental_idx
  on public.vehicle_tracking_access(rental_contract_id)
  where access_mode='per_rental' and status in ('pending_payment','active');
create unique index if not exists vehicle_tracking_access_one_active_account_fulltime_idx
  on public.vehicle_tracking_access(business_id)
  where access_mode in ('monthly_fulltime','annual_fulltime') and status in ('pending_payment','active');

alter table public.tracking_partners enable row level security;
alter table public.tracking_partners force row level security;
alter table public.tracking_access_products enable row level security;
alter table public.tracking_partner_commission_agreements enable row level security;
alter table public.tracking_partner_referrals enable row level security;
alter table public.tracking_access_products force row level security;
alter table public.tracking_partner_commission_agreements force row level security;
alter table public.tracking_partner_referrals force row level security;
alter table public.vehicle_tracking_connections enable row level security;
alter table public.vehicle_tracking_connections force row level security;
alter table public.vehicle_tracking_access enable row level security;
alter table public.vehicle_tracking_access force row level security;

drop policy if exists tracking_partners_active_read on public.tracking_partners;
create policy tracking_partners_active_read on public.tracking_partners
  for select to authenticated using (status='active' or private.is_global_admin());
drop policy if exists tracking_products_active_read on public.tracking_access_products;
create policy tracking_products_active_read on public.tracking_access_products
  for select to authenticated using (is_active or private.is_global_admin());
drop policy if exists tracking_partner_agreements_admin_read on public.tracking_partner_commission_agreements;
create policy tracking_partner_agreements_admin_read on public.tracking_partner_commission_agreements
  for select to authenticated using (private.is_global_admin());
drop policy if exists tracking_partner_referrals_member_read on public.tracking_partner_referrals;
create policy tracking_partner_referrals_member_read on public.tracking_partner_referrals
  for select to authenticated using (private.is_business_member(business_id) or private.is_global_admin());
drop policy if exists vehicle_tracking_connections_member_read on public.vehicle_tracking_connections;
create policy vehicle_tracking_connections_member_read on public.vehicle_tracking_connections
  for select to authenticated using (private.is_business_member(business_id));
drop policy if exists vehicle_tracking_access_member_read on public.vehicle_tracking_access;
create policy vehicle_tracking_access_member_read on public.vehicle_tracking_access
  for select to authenticated using (private.is_business_member(business_id));

-- No direct client writes. Mutations must be implemented through audited,
-- permission-checked Core API/RPC operations in a later implementation increment.
revoke all on public.tracking_partners, public.tracking_access_products,
  public.tracking_partner_commission_agreements, public.tracking_partner_referrals,
  public.vehicle_tracking_connections, public.vehicle_tracking_access from public, anon, authenticated;
grant select on public.tracking_partners, public.tracking_access_products,
  public.tracking_partner_commission_agreements, public.tracking_partner_referrals,
  public.vehicle_tracking_connections, public.vehicle_tracking_access to authenticated;

comment on table public.tracking_partners is
  'Global GPS tracking providers. Commercial contracts are offline; only active partners can be selected.';
comment on table public.tracking_access_products is
  'RentFlow in-app tracking access fees, distinct from provider GPS service charges.';
comment on table public.vehicle_tracking_connections is
  'Links a business vehicle to an existing provider contract and external vehicle reference; no provider passwords or API secrets.';
comment on table public.tracking_partner_commission_agreements is
  'Offline signed GPS partner commission agreements and conversion/recurring terms.';
comment on table public.tracking_partner_referrals is
  'Attributed offline GPS partner contracts and commission reconciliation records.';
comment on table public.vehicle_tracking_access is
  'Paid RentFlow in-app account-level fleet access entitlements: per rental, monthly fulltime, or annual fulltime.';
