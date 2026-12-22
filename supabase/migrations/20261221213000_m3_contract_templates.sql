-- M3.2: business-owned contract templates with immutable published revisions.
create table public.rental_contract_templates (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 120),
  description text check (description is null or length(description) <= 1000),
  status text not null default 'draft' check (status in ('draft','active','archived')),
  current_version integer,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_contract_templates_business_name_key unique (business_id,name),
  constraint rental_contract_templates_id_business_key unique (id,business_id)
);
create index rental_contract_templates_business_status_idx
  on public.rental_contract_templates(business_id,status,updated_at desc);

create table public.rental_contract_template_versions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  template_id uuid not null,
  version_number integer not null check (version_number > 0),
  title text not null check (length(btrim(title)) between 2 and 180),
  body text not null check (length(btrim(body)) between 1 and 30000),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}
  published_by uuid not null references auth.users(id) on delete restrict,
  published_at timestamptz not null default now(),
  constraint rental_contract_template_versions_template_business_fkey
    foreign key (template_id,business_id)
    references public.rental_contract_templates(id,business_id) on delete restrict,
  constraint rental_contract_template_versions_number_key unique (template_id,version_number)
);
create index rental_contract_template_versions_business_published_idx
  on public.rental_contract_template_versions(business_id,published_at desc);

alter table public.rental_contract_templates enable row level security;
alter table public.rental_contract_templates force row level security;
alter table public.rental_contract_template_versions enable row level security;
alter table public.rental_contract_template_versions force row level security;

create policy rental_contract_templates_member_select on public.rental_contract_templates
  for select to authenticated using (private.is_business_member(business_id));
create policy rental_contract_template_versions_member_select on public.rental_contract_template_versions
  for select to authenticated using (private.is_business_member(business_id));

revoke all privileges on table public.rental_contract_templates, public.rental_contract_template_versions from public,anon,authenticated;
grant select on public.rental_contract_templates, public.rental_contract_template_versions to authenticated;

create trigger rental_contract_templates_set_updated_at before update on public.rental_contract_templates
  for each row execute function private.set_updated_at();
create trigger rental_contract_templates_audit after insert or update or delete on public.rental_contract_templates
  for each row execute function private.audit_operational_record();

create or replace function private.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
    or (p_description is not null and length(p_description)>1000) then
    raise exception 'Invalid template name or description' using errcode='22023';
  end if;
  insert into public.rental_contract_templates(business_id,name,description,created_by)
    values(p_business_id,btrim(p_name),nullif(btrim(p_description),''),v_user)
    returning id into v_id;
  return v_id;
end $$;
create or replace function public.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_contract_template(p_business_id,p_name,p_description); $$;
revoke all on function private.create_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.create_rental_contract_template(uuid,text,text) to authenticated;
revoke all on function public.create_rental_contract_template(uuid,text,text) from public,anon;
grant execute on function public.create_rental_contract_template(uuid,text,text) to authenticated;

create or replace function private.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_template public.rental_contract_templates%rowtype; v_next integer; v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_template from public.rental_contract_templates where id=p_template_id for update;
  if not found then raise exception 'Template not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_template.business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_title is null or length(btrim(p_title)) not between 2 and 180
    or p_body is null or length(btrim(p_body)) not between 1 and 30000 then
    raise exception 'Invalid template title or body' using errcode='22023';
  end if;
  v_next := coalesce(v_template.current_version,0)+1;
  insert into public.rental_contract_template_versions(business_id,template_id,version_number,title,body,content_hash,published_by)
    values(v_template.business_id,v_template.id,v_next,btrim(p_title),p_body,encode(extensions.digest(btrim(p_title)||E'\n'||p_body,'sha256'),'hex'),v_user)
    returning id into v_id;
  update public.rental_contract_templates set status='active',current_version=v_next where id=v_template.id;
  return v_id;
end $$;
create or replace function public.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language sql security invoker set search_path=''
as $$ select private.publish_rental_contract_template(p_template_id,p_title,p_body); $$;
revoke all on function private.publish_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.publish_rental_contract_template(uuid,text,text) to authenticated;
revoke all on function public.publish_rental_contract_template(uuid,text,text) from public,anon;
grant execute on function public.publish_rental_contract_template(uuid,text,text) to authenticated;
),
  published_by uuid not null references auth.users(id) on delete restrict,
  published_at timestamptz not null default now(),
  constraint rental_contract_template_versions_template_business_fkey
    foreign key (template_id,business_id)
    references public.rental_contract_templates(id,business_id) on delete restrict,
  constraint rental_contract_template_versions_number_key unique (template_id,version_number)
);
create index rental_contract_template_versions_business_published_idx
  on public.rental_contract_template_versions(business_id,published_at desc);

alter table public.rental_contract_templates enable row level security;
alter table public.rental_contract_templates force row level security;
alter table public.rental_contract_template_versions enable row level security;
alter table public.rental_contract_template_versions force row level security;

create policy rental_contract_templates_member_select on public.rental_contract_templates
  for select to authenticated using (private.is_business_member(business_id));
create policy rental_contract_template_versions_member_select on public.rental_contract_template_versions
  for select to authenticated using (private.is_business_member(business_id));

revoke all privileges on table public.rental_contract_templates, public.rental_contract_template_versions from public,anon,authenticated;
grant select on public.rental_contract_templates, public.rental_contract_template_versions to authenticated;

create trigger rental_contract_templates_set_updated_at before update on public.rental_contract_templates
  for each row execute function private.set_updated_at();
create trigger rental_contract_templates_audit after insert or update or delete on public.rental_contract_templates
  for each row execute function private.audit_operational_record();

create or replace function private.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
    or (p_description is not null and length(p_description)>1000) then
    raise exception 'Invalid template name or description' using errcode='22023';
  end if;
  insert into public.rental_contract_templates(business_id,name,description,created_by)
    values(p_business_id,btrim(p_name),nullif(btrim(p_description),''),v_user)
    returning id into v_id;
  return v_id;
end $$;
create or replace function public.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_contract_template(p_business_id,p_name,p_description); $$;
revoke all on function private.create_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.create_rental_contract_template(uuid,text,text) to authenticated;
revoke all on function public.create_rental_contract_template(uuid,text,text) from public,anon;
grant execute on function public.create_rental_contract_template(uuid,text,text) to authenticated;

create or replace function private.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_template public.rental_contract_templates%rowtype; v_next integer; v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_template from public.rental_contract_templates where id=p_template_id for update;
  if not found then raise exception 'Template not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_template.business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_title is null or length(btrim(p_title)) not between 2 and 180
    or p_body is null or length(btrim(p_body)) not between 1 and 30000 then
    raise exception 'Invalid template title or body' using errcode='22023';
  end if;
  v_next := coalesce(v_template.current_version,0)+1;
  insert into public.rental_contract_template_versions(business_id,template_id,version_number,title,body,content_hash,published_by)
    values(v_template.business_id,v_template.id,v_next,btrim(p_title),p_body,md5(btrim(p_title)||E'\n'||p_body),v_user)
    returning id into v_id;
  update public.rental_contract_templates set status='active',current_version=v_next where id=v_template.id;
  return v_id;
end $$;
create or replace function public.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language sql security invoker set search_path=''
as $$ select private.publish_rental_contract_template(p_template_id,p_title,p_body); $$;
revoke all on function private.publish_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.publish_rental_contract_template(uuid,text,text) to authenticated;
revoke all on function public.publish_rental_contract_template(uuid,text,text) from public,anon;
grant execute on function public.publish_rental_contract_template(uuid,text,text) to authenticated;
,
  published_by uuid not null references auth.users(id) on delete restrict,
  published_at timestamptz not null default now(),
  constraint rental_contract_template_versions_template_business_fkey
    foreign key (template_id,business_id)
    references public.rental_contract_templates(id,business_id) on delete restrict,
  constraint rental_contract_template_versions_number_key unique (template_id,version_number)
);
create index rental_contract_template_versions_business_published_idx
  on public.rental_contract_template_versions(business_id,published_at desc);

alter table public.rental_contract_templates enable row level security;
alter table public.rental_contract_templates force row level security;
alter table public.rental_contract_template_versions enable row level security;
alter table public.rental_contract_template_versions force row level security;

create policy rental_contract_templates_member_select on public.rental_contract_templates
  for select to authenticated using (private.is_business_member(business_id));
create policy rental_contract_template_versions_member_select on public.rental_contract_template_versions
  for select to authenticated using (private.is_business_member(business_id));

revoke all privileges on table public.rental_contract_templates, public.rental_contract_template_versions from public,anon,authenticated;
grant select on public.rental_contract_templates, public.rental_contract_template_versions to authenticated;

create trigger rental_contract_templates_set_updated_at before update on public.rental_contract_templates
  for each row execute function private.set_updated_at();
create trigger rental_contract_templates_audit after insert or update or delete on public.rental_contract_templates
  for each row execute function private.audit_operational_record();

create or replace function private.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
    or (p_description is not null and length(p_description)>1000) then
    raise exception 'Invalid template name or description' using errcode='22023';
  end if;
  insert into public.rental_contract_templates(business_id,name,description,created_by)
    values(p_business_id,btrim(p_name),nullif(btrim(p_description),''),v_user)
    returning id into v_id;
  return v_id;
end $$;
create or replace function public.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_contract_template(p_business_id,p_name,p_description); $$;
revoke all on function private.create_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.create_rental_contract_template(uuid,text,text) to authenticated;
revoke all on function public.create_rental_contract_template(uuid,text,text) from public,anon;
grant execute on function public.create_rental_contract_template(uuid,text,text) to authenticated;

create or replace function private.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_template public.rental_contract_templates%rowtype; v_next integer; v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_template from public.rental_contract_templates where id=p_template_id for update;
  if not found then raise exception 'Template not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_template.business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_title is null or length(btrim(p_title)) not between 2 and 180
    or p_body is null or length(btrim(p_body)) not between 1 and 30000 then
    raise exception 'Invalid template title or body' using errcode='22023';
  end if;
  v_next := coalesce(v_template.current_version,0)+1;
  insert into public.rental_contract_template_versions(business_id,template_id,version_number,title,body,content_hash,published_by)
    values(v_template.business_id,v_template.id,v_next,btrim(p_title),p_body,encode(extensions.digest(btrim(p_title)||E'\n'||p_body,'sha256'),'hex'),v_user)
    returning id into v_id;
  update public.rental_contract_templates set status='active',current_version=v_next where id=v_template.id;
  return v_id;
end $$;
create or replace function public.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language sql security invoker set search_path=''
as $$ select private.publish_rental_contract_template(p_template_id,p_title,p_body); $$;
revoke all on function private.publish_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.publish_rental_contract_template(uuid,text,text) to authenticated;
revoke all on function public.publish_rental_contract_template(uuid,text,text) from public,anon;
grant execute on function public.publish_rental_contract_template(uuid,text,text) to authenticated;
),
  published_by uuid not null references auth.users(id) on delete restrict,
  published_at timestamptz not null default now(),
  constraint rental_contract_template_versions_template_business_fkey
    foreign key (template_id,business_id)
    references public.rental_contract_templates(id,business_id) on delete restrict,
  constraint rental_contract_template_versions_number_key unique (template_id,version_number)
);
create index rental_contract_template_versions_business_published_idx
  on public.rental_contract_template_versions(business_id,published_at desc);

alter table public.rental_contract_templates enable row level security;
alter table public.rental_contract_templates force row level security;
alter table public.rental_contract_template_versions enable row level security;
alter table public.rental_contract_template_versions force row level security;

create policy rental_contract_templates_member_select on public.rental_contract_templates
  for select to authenticated using (private.is_business_member(business_id));
create policy rental_contract_template_versions_member_select on public.rental_contract_template_versions
  for select to authenticated using (private.is_business_member(business_id));

revoke all privileges on table public.rental_contract_templates, public.rental_contract_template_versions from public,anon,authenticated;
grant select on public.rental_contract_templates, public.rental_contract_template_versions to authenticated;

create trigger rental_contract_templates_set_updated_at before update on public.rental_contract_templates
  for each row execute function private.set_updated_at();
create trigger rental_contract_templates_audit after insert or update or delete on public.rental_contract_templates
  for each row execute function private.audit_operational_record();

create or replace function private.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
    or (p_description is not null and length(p_description)>1000) then
    raise exception 'Invalid template name or description' using errcode='22023';
  end if;
  insert into public.rental_contract_templates(business_id,name,description,created_by)
    values(p_business_id,btrim(p_name),nullif(btrim(p_description),''),v_user)
    returning id into v_id;
  return v_id;
end $$;
create or replace function public.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_contract_template(p_business_id,p_name,p_description); $$;
revoke all on function private.create_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.create_rental_contract_template(uuid,text,text) to authenticated;
revoke all on function public.create_rental_contract_template(uuid,text,text) from public,anon;
grant execute on function public.create_rental_contract_template(uuid,text,text) to authenticated;

create or replace function private.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_template public.rental_contract_templates%rowtype; v_next integer; v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_template from public.rental_contract_templates where id=p_template_id for update;
  if not found then raise exception 'Template not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_template.business_id,array['owner','admin','manager']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_title is null or length(btrim(p_title)) not between 2 and 180
    or p_body is null or length(btrim(p_body)) not between 1 and 30000 then
    raise exception 'Invalid template title or body' using errcode='22023';
  end if;
  v_next := coalesce(v_template.current_version,0)+1;
  insert into public.rental_contract_template_versions(business_id,template_id,version_number,title,body,content_hash,published_by)
    values(v_template.business_id,v_template.id,v_next,btrim(p_title),p_body,md5(btrim(p_title)||E'\n'||p_body),v_user)
    returning id into v_id;
  update public.rental_contract_templates set status='active',current_version=v_next where id=v_template.id;
  return v_id;
end $$;
create or replace function public.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language sql security invoker set search_path=''
as $$ select private.publish_rental_contract_template(p_template_id,p_title,p_body); $$;
revoke all on function private.publish_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.publish_rental_contract_template(uuid,text,text) to authenticated;
revoke all on function public.publish_rental_contract_template(uuid,text,text) from public,anon;
grant execute on function public.publish_rental_contract_template(uuid,text,text) to authenticated;
