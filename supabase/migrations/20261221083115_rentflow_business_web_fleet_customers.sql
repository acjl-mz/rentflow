-- Mirrors the already-applied hosted migration 20261221083115.
create table if not exists public.vehicles (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
 registration_number text not null, make text not null, model text not null,
 manufacture_year integer check(manufacture_year between 1950 and 2100), color text,
 transmission text not null default 'unknown' check(transmission in ('manual','automatic','unknown')),
 fuel_type text not null default 'unknown' check(fuel_type in ('petrol','diesel','hybrid','electric','unknown')),
 seats integer check(seats between 1 and 100), daily_rate numeric(14,2) check(daily_rate is null or daily_rate>=0),
 status text not null default 'available' check(status in ('available','rented','maintenance','inactive')),
 notes text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(business_id,registration_number),unique(id,business_id)
);
create index if not exists vehicles_business_status_idx on public.vehicles(business_id,status);
create table if not exists public.customers (
 id uuid primary key default gen_random_uuid(),business_id uuid not null references public.businesses(id) on delete cascade,
 full_name text not null check(length(btrim(full_name)) between 2 and 160),phone text,email text,document_type text,document_number text,notes text,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(id,business_id)
);
create index if not exists customers_business_name_idx on public.customers(business_id,full_name);
alter table public.vehicles enable row level security; alter table public.vehicles force row level security;
alter table public.customers enable row level security; alter table public.customers force row level security;
drop policy if exists vehicles_member_select on public.vehicles;
create policy vehicles_member_select on public.vehicles for select to authenticated using(private.is_business_member(business_id));
drop policy if exists vehicles_member_insert on public.vehicles;
create policy vehicles_member_insert on public.vehicles for insert to authenticated with check(private.has_business_role(business_id,array['owner','admin','manager','operations']));
drop policy if exists vehicles_manager_update on public.vehicles;
create policy vehicles_manager_update on public.vehicles for update to authenticated using(private.has_business_role(business_id,array['owner','admin','manager','operations'])) with check(private.has_business_role(business_id,array['owner','admin','manager','operations']));
drop policy if exists vehicles_manager_delete on public.vehicles;
create policy vehicles_manager_delete on public.vehicles for delete to authenticated using(private.has_business_role(business_id,array['owner','admin','manager']));
drop policy if exists customers_member_select on public.customers;
create policy customers_member_select on public.customers for select to authenticated using(private.is_business_member(business_id));
drop policy if exists customers_member_insert on public.customers;
create policy customers_member_insert on public.customers for insert to authenticated with check(private.has_business_role(business_id,array['owner','admin','manager','operations']));
drop policy if exists customers_manager_update on public.customers;
create policy customers_manager_update on public.customers for update to authenticated using(private.has_business_role(business_id,array['owner','admin','manager','operations'])) with check(private.has_business_role(business_id,array['owner','admin','manager','operations']));
drop policy if exists customers_manager_delete on public.customers;
create policy customers_manager_delete on public.customers for delete to authenticated using(private.has_business_role(business_id,array['owner','admin','manager']));
grant select,insert,update,delete on public.vehicles,public.customers to authenticated;
create or replace function private.audit_operational_record()
returns trigger language plpgsql security definer set search_path='pg_catalog'
as $$ declare v_row jsonb; begin
 if tg_op='DELETE' then v_row:=to_jsonb(old); else v_row:=to_jsonb(new); end if;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,metadata)
 values((v_row->>'business_id')::uuid,(select auth.uid()),lower(tg_table_name)||'.'||lower(tg_op),tg_table_name,v_row->>'id',jsonb_build_object('source','database_trigger'));
 if tg_op='DELETE' then return old; else return new; end if;
end; $$;
revoke all on function private.audit_operational_record() from public,anon,authenticated;
drop trigger if exists vehicles_set_updated_at on public.vehicles;
create trigger vehicles_set_updated_at before update on public.vehicles for each row execute function private.set_updated_at();
drop trigger if exists customers_set_updated_at on public.customers;
create trigger customers_set_updated_at before update on public.customers for each row execute function private.set_updated_at();
drop trigger if exists vehicles_audit on public.vehicles;
create trigger vehicles_audit after insert or update or delete on public.vehicles for each row execute function private.audit_operational_record();
drop trigger if exists customers_audit on public.customers;
create trigger customers_audit after insert or update or delete on public.customers for each row execute function private.audit_operational_record();
