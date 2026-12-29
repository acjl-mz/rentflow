-- M4: separate tenant-to-lessor collection from lessor-to-platform payments.
-- The 80/20 platform distribution remains independent from the M-Pesa API fee.
create table if not exists public.rental_business_payment_settings (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  collection_mode text not null default 'lessor_channels'
    check (collection_mode in ('rentflow_mpesa_api','lessor_channels')),
  api_fee_payer text not null default 'lessor_deducted'
    check (api_fee_payer in ('lessor_deducted','tenant_added')),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.rental_business_payment_settings enable row level security;
alter table public.rental_business_payment_settings force row level security;
drop policy if exists rental_business_payment_settings_member_read on public.rental_business_payment_settings;
create policy rental_business_payment_settings_member_read on public.rental_business_payment_settings
  for select to authenticated using (private.is_business_member(business_id));
drop policy if exists rental_business_payment_settings_owner_write on public.rental_business_payment_settings;
create policy rental_business_payment_settings_owner_write on public.rental_business_payment_settings
  for all to authenticated
  using (private.has_business_role(business_id,array['owner','admin']))
  with check (private.has_business_role(business_id,array['owner','admin']));
revoke all on public.rental_business_payment_settings from public,anon;
grant select,insert,update on public.rental_business_payment_settings to authenticated;

create table if not exists public.rental_business_payment_channels (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  channel_type text not null check (channel_type in ('mpesa','emola','mkesh','bank')),
  label text not null check (length(btrim(label)) between 2 and 100),
  account_name text not null check (length(btrim(account_name)) between 2 and 160),
  account_number text not null check (length(btrim(account_number)) between 3 and 120),
  bank_name text,
  branch_name text,
  instructions text not null default '' check (length(instructions) <= 1000),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_business_payment_channels_id_business_key unique(id,business_id)
);
create index if not exists rental_business_payment_channels_active_idx
  on public.rental_business_payment_channels(business_id,is_active,display_order,created_at);
alter table public.rental_business_payment_channels enable row level security;
alter table public.rental_business_payment_channels force row level security;
drop policy if exists rental_business_payment_channels_member_read on public.rental_business_payment_channels;
create policy rental_business_payment_channels_member_read on public.rental_business_payment_channels
  for select to authenticated using (private.is_business_member(business_id));
drop policy if exists rental_business_payment_channels_owner_write on public.rental_business_payment_channels;
create policy rental_business_payment_channels_owner_write on public.rental_business_payment_channels
  for all to authenticated
  using (private.has_business_role(business_id,array['owner','admin']))
  with check (private.has_business_role(business_id,array['owner','admin']));
revoke all on public.rental_business_payment_channels from public,anon;
grant select,insert,update,delete on public.rental_business_payment_channels to authenticated;

create table if not exists public.rental_platform_payment_channels (
  id uuid primary key default gen_random_uuid(),
  channel_type text not null check (channel_type in ('mpesa','emola','mkesh','bank')),
  label text not null check (length(btrim(label)) between 2 and 100),
  account_name text not null check (length(btrim(account_name)) between 2 and 160),
  account_number text not null check (length(btrim(account_number)) between 3 and 120),
  bank_name text,
  branch_name text,
  instructions text not null default '' check (length(instructions) <= 1000),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rental_platform_payment_channels_active_idx
  on public.rental_platform_payment_channels(is_active,display_order,created_at);
alter table public.rental_platform_payment_channels enable row level security;
alter table public.rental_platform_payment_channels force row level security;
drop policy if exists rental_platform_payment_channels_signed_in_read on public.rental_platform_payment_channels;
create policy rental_platform_payment_channels_signed_in_read on public.rental_platform_payment_channels
  for select to authenticated using (true);
drop policy if exists rental_platform_payment_channels_super_admin_write on public.rental_platform_payment_channels;
create policy rental_platform_payment_channels_super_admin_write on public.rental_platform_payment_channels
  for all to authenticated
  using (public.is_global_admin())
  with check (public.is_global_admin());
revoke all on public.rental_platform_payment_channels from public,anon;
grant select,insert,update,delete on public.rental_platform_payment_channels to authenticated;

alter table public.rental_payment_transactions
  add column if not exists payment_route text not null default 'lessor_channels'
    check (payment_route in ('lessor_channels','rentflow_mpesa_api')),
  add column if not exists api_fee_rate_bps integer not null default 0
    check (api_fee_rate_bps between 0 and 1200),
  add column if not exists api_fee_amount numeric(14,2) not null default 0
    check (api_fee_amount >= 0),
  add column if not exists api_fee_payer text
    check (api_fee_payer is null or api_fee_payer in ('lessor_deducted','tenant_added')),
  add column if not exists tenant_total_amount numeric(14,2)
    check (tenant_total_amount is null or tenant_total_amount > 0),
  add column if not exists lessor_net_amount numeric(14,2)
    check (lessor_net_amount is null or lessor_net_amount >= 0),
  add column if not exists payment_channel_id uuid,
  add column if not exists fee_policy_snapshot jsonb not null default '{}'::jsonb;

alter table public.rental_payment_transactions
  drop constraint if exists rental_payment_transactions_method_check;
alter table public.rental_payment_transactions
  add constraint rental_payment_transactions_method_check
  check (method in ('bank_transfer','mpesa_c2b','emola_direct','mkesh_direct'));

alter table public.rental_payment_transactions
  add constraint rental_payment_transactions_fee_snapshot_check
  check (
    (payment_route='lessor_channels' and api_fee_rate_bps=0 and api_fee_amount=0
      and api_fee_payer is null and (tenant_total_amount is null or tenant_total_amount=amount)
      and (lessor_net_amount is null or lessor_net_amount=amount))
    or
    (payment_route='rentflow_mpesa_api' and method='mpesa_c2b'
      and api_fee_rate_bps in (1000,1200) and api_fee_payer is not null
      and tenant_total_amount is not null and lessor_net_amount is not null)
  );

create table if not exists public.rental_payment_fee_policy_audit (
  id bigint generated always as identity primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  old_collection_mode text,
  new_collection_mode text not null,
  old_api_fee_payer text,
  new_api_fee_payer text not null,
  changed_at timestamptz not null default now()
);
alter table public.rental_payment_fee_policy_audit enable row level security;
alter table public.rental_payment_fee_policy_audit force row level security;
drop policy if exists rental_payment_fee_policy_audit_finance_read on public.rental_payment_fee_policy_audit;
create policy rental_payment_fee_policy_audit_finance_read on public.rental_payment_fee_policy_audit
  for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
revoke all on public.rental_payment_fee_policy_audit from public,anon,authenticated;
grant select on public.rental_payment_fee_policy_audit to authenticated;

create or replace function private.audit_rental_payment_settings()
returns trigger language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_actor uuid := auth.uid();
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if tg_op='INSERT' then
    insert into public.rental_payment_fee_policy_audit(business_id,actor_user_id,new_collection_mode,new_api_fee_payer)
    values(new.business_id,v_actor,new.collection_mode,new.api_fee_payer);
  else
    if old.collection_mode is distinct from new.collection_mode or old.api_fee_payer is distinct from new.api_fee_payer then
      insert into public.rental_payment_fee_policy_audit(business_id,actor_user_id,old_collection_mode,new_collection_mode,old_api_fee_payer,new_api_fee_payer)
      values(new.business_id,v_actor,old.collection_mode,new.collection_mode,old.api_fee_payer,new.api_fee_payer);
    end if;
  end if;
  return new;
end $$;
revoke all on function private.audit_rental_payment_settings() from public,anon,authenticated;
drop trigger if exists rental_payment_settings_audit on public.rental_business_payment_settings;
create trigger rental_payment_settings_audit after insert or update on public.rental_business_payment_settings
  for each row execute function private.audit_rental_payment_settings();

-- Fee rates are derived from the account's persisted classification, never from
-- client input. Existing rental_operator accounts use the company rate; a future
-- individual_owner account type uses the individual rate.
create or replace function private.rental_mpesa_api_fee_rate_bps(p_business_id uuid)
returns integer language sql stable security definer set search_path=''
as $$
  select case when b.business_type='individual_owner' then 1000 else 1200 end
  from public.businesses b where b.id=p_business_id and b.archived_at is null
$$;
revoke all on function private.rental_mpesa_api_fee_rate_bps(uuid) from public,anon,authenticated;
