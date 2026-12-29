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
  drop constraint if exists rental_payment_transactions_channel_business_fkey;
alter table public.rental_payment_transactions
  add constraint rental_payment_transactions_channel_business_fkey
  foreign key (payment_channel_id,business_id)
  references public.rental_business_payment_channels(id,business_id) on delete restrict;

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
as $function$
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
end $function$;
revoke all on function private.audit_rental_payment_settings() from public,anon,authenticated;
drop trigger if exists rental_payment_settings_audit on public.rental_business_payment_settings;
create trigger rental_payment_settings_audit after insert or update on public.rental_business_payment_settings
  for each row execute function private.audit_rental_payment_settings();

-- The classification is controlled by the business profile, not payment settings.
-- Fee rates are derived from persisted account classification, never client input.
create or replace function private.rental_mpesa_api_fee_rate_bps(p_business_id uuid)
returns integer language sql stable security definer set search_path=''
as $function$
  select case b.business_type when 'individual_owner' then 1000 when 'rental_operator' then 1200 else null end
  from public.businesses b where b.id=p_business_id and b.archived_at is null
$function$;
revoke all on function private.rental_mpesa_api_fee_rate_bps(uuid) from public,anon,authenticated;

-- Snapshot and calculate the API fee in the database. Client-supplied fee fields
-- are ignored; later updates cannot rewrite the applied policy or amounts.
create or replace function private.snapshot_rental_payment_fee()
returns trigger language plpgsql security definer set search_path='pg_catalog'
as $function$
declare v_settings public.rental_business_payment_settings%rowtype; v_rate integer;
begin
  if tg_op='UPDATE' then
    if new.amount is distinct from old.amount or new.business_id is distinct from old.business_id or
       new.charge_id is distinct from old.charge_id then
      raise exception 'Payment principal is immutable after creation' using errcode='42501';
    end if;
    if new.payment_channel_id is distinct from old.payment_channel_id or new.method is distinct from old.method then
      if old.payment_channel_id is not null or new.payment_channel_id is null or
         old.status<>'proof_submitted' or new.status<>'proof_submitted' or
         old.payment_route<>'lessor_channels' then
        raise exception 'Payment channel and method are immutable after initial assignment' using errcode='42501';
      end if;
      if not exists (
        select 1 from public.rental_business_payment_channels c
        where c.id=new.payment_channel_id and c.business_id=new.business_id and c.is_active
          and new.method=case c.channel_type
            when 'mpesa' then 'mpesa_c2b'
            when 'emola' then 'emola_direct'
            when 'mkesh' then 'mkesh_direct'
            when 'bank' then 'bank_transfer'
          end
      ) then raise exception 'Selected lessor payment channel is unavailable or mismatched' using errcode='22023'; end if;
    end if;
    if row(new.payment_route,new.api_fee_rate_bps,new.api_fee_amount,new.api_fee_payer,new.tenant_total_amount,new.lessor_net_amount,new.fee_policy_snapshot)
       is distinct from
       row(old.payment_route,old.api_fee_rate_bps,old.api_fee_amount,old.api_fee_payer,old.tenant_total_amount,old.lessor_net_amount,old.fee_policy_snapshot) then
      raise exception 'Payment fee snapshot is immutable' using errcode='42501';
    end if;
    return new;
  end if;

  if new.payment_route='lessor_channels' then
    if exists (select 1 from public.rental_business_payment_settings s where s.business_id=new.business_id and s.collection_mode='rentflow_mpesa_api') then
      raise exception 'Business has selected the RentFlow M-Pesa API collection route' using errcode='22023';
    end if;
    if new.payment_channel_id is not null and not exists (
      select 1 from public.rental_business_payment_channels c
      where c.id=new.payment_channel_id and c.business_id=new.business_id and c.is_active
    ) then raise exception 'Selected lessor payment channel is unavailable' using errcode='22023'; end if;
    new.api_fee_rate_bps:=0; new.api_fee_amount:=0; new.api_fee_payer:=null;
    new.tenant_total_amount:=new.amount; new.lessor_net_amount:=new.amount;
    new.fee_policy_snapshot:=jsonb_build_object('route','lessor_channels','api_fee_rate_bps',0,'api_fee_amount',0);
    return new;
  end if;

  select * into v_settings from public.rental_business_payment_settings where business_id=new.business_id;
  if not found or v_settings.collection_mode<>'rentflow_mpesa_api' then
    raise exception 'RentFlow M-Pesa API is not enabled for this business' using errcode='22023';
  end if;
  if new.method<>'mpesa_c2b' or new.payment_channel_id is not null then raise exception 'Integrated API payments must use M-Pesa and cannot reference a lessor channel' using errcode='22023'; end if;
  v_rate:=private.rental_mpesa_api_fee_rate_bps(new.business_id);
  if v_rate is null then raise exception 'Unsupported business classification for API fee' using errcode='22023'; end if;
  new.api_fee_rate_bps:=v_rate;
  new.api_fee_amount:=round(new.amount*v_rate/10000.0,2);
  new.api_fee_payer:=v_settings.api_fee_payer;
  if v_settings.api_fee_payer='tenant_added' then
    new.tenant_total_amount:=new.amount+new.api_fee_amount;
    new.lessor_net_amount:=new.amount;
  else
    new.tenant_total_amount:=new.amount;
    new.lessor_net_amount:=new.amount-new.api_fee_amount;
  end if;
  new.fee_policy_snapshot:=jsonb_build_object(
    'route','rentflow_mpesa_api','business_type',(select b.business_type from public.businesses b where b.id=new.business_id),
    'api_fee_rate_bps',v_rate,'api_fee_amount',new.api_fee_amount,
    'api_fee_payer',v_settings.api_fee_payer,'principal_amount',new.amount,
    'tenant_total_amount',new.tenant_total_amount,'lessor_net_amount',new.lessor_net_amount,
    'captured_at',now()
  );
  return new;
end $function$;
revoke all on function private.snapshot_rental_payment_fee() from public,anon,authenticated;
drop trigger if exists rental_payment_fee_snapshot on public.rental_payment_transactions;
create trigger rental_payment_fee_snapshot before insert or update on public.rental_payment_transactions
  for each row execute function private.snapshot_rental_payment_fee();


-- Atomically bind a tenant's proof to the active lessor channel they selected.
create or replace function private.register_rental_customer_payment_proof_with_channel(
  p_token text,p_charge_id uuid,p_payment_id uuid,p_amount numeric,p_reference text,
  p_storage_path text,p_media_type text,p_size bigint,p_sha256 text,p_payment_channel_id uuid
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $function$
declare v_payment uuid; v_business_id uuid; v_channel public.rental_business_payment_channels%rowtype; v_method text;
begin
  if p_payment_channel_id is null then raise exception 'A payment channel must be selected' using errcode='22023'; end if;
  v_payment:=private.register_rental_customer_payment_proof(
    p_token,p_charge_id,p_payment_id,p_amount,p_reference,p_storage_path,p_media_type,p_size,p_sha256
  );
  select l.business_id into v_business_id from public.rental_customer_access_links l
    where l.token_hash=encode(extensions.digest(p_token,'sha256'),'hex')
      and l.revoked_at is null and l.expires_at>now();
  select * into v_channel from public.rental_business_payment_channels c
    where c.id=p_payment_channel_id and c.business_id=v_business_id and c.is_active;
  if not found then raise exception 'Selected lessor payment channel is unavailable' using errcode='22023'; end if;
  v_method:=case v_channel.channel_type when 'mpesa' then 'mpesa_c2b'
    when 'emola' then 'emola_direct' when 'mkesh' then 'mkesh_direct' when 'bank' then 'bank_transfer' end;
  update public.rental_payment_transactions
    set payment_channel_id=p_payment_channel_id,method=v_method
    where id=v_payment and business_id=v_business_id and status='proof_submitted';
  if not found then raise exception 'Could not bind selected payment channel' using errcode='P0002'; end if;
  return v_payment;
end $function$;
revoke all on function private.register_rental_customer_payment_proof_with_channel(text,uuid,uuid,numeric,text,text,text,bigint,text,uuid) from public,anon,authenticated;

create or replace function public.register_rental_customer_payment_proof_with_channel(
  p_token text,p_charge_id uuid,p_payment_id uuid,p_amount numeric,p_reference text,
  p_storage_path text,p_media_type text,p_size bigint,p_sha256 text,p_payment_channel_id uuid
) returns uuid language sql security definer set search_path=''
as $function$
  select private.register_rental_customer_payment_proof_with_channel($1,$2,$3,$4,$5,$6,$7,$8,$9,$10);
$function$;
revoke all on function public.register_rental_customer_payment_proof_with_channel(text,uuid,uuid,numeric,text,text,text,bigint,text,uuid) from public,anon,authenticated;
grant execute on function public.register_rental_customer_payment_proof_with_channel(text,uuid,uuid,numeric,text,text,text,bigint,text,uuid) to service_role;
