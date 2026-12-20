-- RentFlow M1 — Core foundation
-- PostgreSQL/Supabase baseline migration. Tenant membership is created atomically
-- by a database trigger; clients cannot self-assign or change their membership role.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  business_type text not null default 'rental_operator'
    check (business_type in ('individual_owner', 'rental_operator')),
  country_code char(2) not null default 'MZ',
  currency_code char(3) not null default 'MZN',
  timezone text not null default 'Africa/Maputo',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint businesses_name_check check (length(btrim(name)) between 2 and 160)
);

create table public.business_memberships (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','manager','operations','finance','viewer')),
  status text not null default 'active'
    check (status in ('invited','active','suspended','revoked')),
  invited_by uuid references auth.users(id) on delete set null,
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, user_id)
);

create table public.business_settings (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  timezone text not null default 'Africa/Maputo',
  currency_code char(3) not null default 'MZN',
  locale text not null default 'pt-MZ',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  business_id uuid not null references public.businesses(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (length(btrim(action)) between 2 and 120),
  entity_type text not null check (length(btrim(entity_type)) between 2 and 120),
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create index businesses_created_by_idx on public.businesses(created_by);
create index memberships_user_status_idx on public.business_memberships(user_id,status);
create index memberships_business_role_idx on public.business_memberships(business_id,role) where status='active';
create index memberships_invited_by_idx on public.business_memberships(invited_by) where invited_by is not null;
create index audit_events_business_time_idx on public.audit_events(business_id,occurred_at desc);
create index audit_events_actor_time_idx on public.audit_events(actor_user_id,occurred_at desc);

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = 'pg_catalog'
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.is_business_member(p_business_id uuid)
returns boolean language sql stable security definer set search_path = 'pg_catalog'
as $$
  select exists (
    select 1 from public.business_memberships m
    where m.business_id = p_business_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create or replace function private.has_business_role(p_business_id uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = 'pg_catalog'
as $$
  select exists (
    select 1 from public.business_memberships m
    where m.business_id = p_business_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = any(p_roles)
  );
$$;

revoke all on function private.set_updated_at() from public,anon,authenticated;
revoke all on function private.is_business_member(uuid) from public,anon;
revoke all on function private.has_business_role(uuid,text[]) from public,anon;
grant usage on schema private to authenticated;
grant execute on function private.is_business_member(uuid) to authenticated;
grant execute on function private.has_business_role(uuid,text[]) to authenticated;

create or replace function private.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = 'pg_catalog'
as $$
begin
  insert into public.profiles(id,full_name,phone)
  values (
    new.id,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name',new.raw_user_meta_data ->> 'name','')),''),
    nullif(btrim(coalesce(new.phone,'')),'')
  )
  on conflict(id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_auth_user() from public,anon,authenticated;

create or replace function private.bootstrap_business()
returns trigger language plpgsql security definer set search_path = 'pg_catalog'
as $$
begin
  insert into public.business_memberships(business_id,user_id,role,status,invited_by,joined_at)
  values(new.id,new.created_by,'owner','active',new.created_by,now());
  insert into public.business_settings(business_id) values(new.id);
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,metadata)
  values(new.id,new.created_by,'business.created','business',new.id::text,
         jsonb_build_object('source','database_trigger'));
  return new;
end;
$$;
revoke all on function private.bootstrap_business() from public,anon,authenticated;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function private.set_updated_at();
create trigger businesses_set_updated_at before update on public.businesses
for each row execute function private.set_updated_at();
create trigger memberships_set_updated_at before update on public.business_memberships
for each row execute function private.set_updated_at();
create trigger on_auth_user_created_rentflow after insert on auth.users
for each row execute function private.handle_new_auth_user();
create trigger businesses_bootstrap after insert on public.businesses
for each row execute function private.bootstrap_business();
