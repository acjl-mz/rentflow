-- M3.3-M3.6: customer portal, inspection lifecycle, evidence, optional protection and incidents.
-- This migration is code-only until separately authorised for production.
create extension if not exists pgcrypto with schema extensions;

alter table public.rental_contracts
  add constraint rental_contracts_id_business_key unique(id,business_id),
  add column template_version_id uuid,
  add column document_title text,
  add column document_body text,
  add column document_hash text;
alter table public.rental_contracts
  add constraint rental_contracts_template_version_business_fkey
    foreign key(template_version_id,business_id)
    references public.rental_contract_template_versions(id,business_id) on delete restrict,
  add constraint rental_contracts_document_hash_check
    check(document_hash is null or document_hash ~ '^[0-9a-f]{64}$');

alter table public.rental_contract_template_versions
  add constraint rental_contract_template_versions_id_business_key unique(id,business_id);

create table public.rental_customer_access_links (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 contract_id uuid not null,
 customer_id uuid not null,
 token_hash text not null unique check(token_hash ~ '^[0-9a-f]{64}$'),
 expires_at timestamptz not null,
 revoked_at timestamptz,
 last_used_at timestamptz,
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 constraint rental_customer_access_contract_business_fkey foreign key(contract_id,business_id)
   references public.rental_contracts(id,business_id) on delete cascade,
 constraint rental_customer_access_customer_business_fkey foreign key(customer_id,business_id)
   references public.customers(id,business_id) on delete restrict
);
create index rental_customer_access_links_contract_idx on public.rental_customer_access_links(contract_id,created_at desc);
alter table public.rental_customer_access_links enable row level security;
alter table public.rental_customer_access_links force row level security;
create policy rental_customer_access_links_member_select on public.rental_customer_access_links
 for select to authenticated using(private.is_business_member(business_id));
revoke all on public.rental_customer_access_links from public,anon,authenticated;
grant select on public.rental_customer_access_links to authenticated;

create table public.rental_vehicle_inspections (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 contract_id uuid not null,
 inspection_type text not null check(inspection_type in ('handover','return')),
 status text not null default 'recorded' check(status in ('recorded','review_requested','review_expired','finalized')),
 odometer_km integer not null check(odometer_km>=0),
 fuel_percent integer not null check(fuel_percent between 0 and 100),
 checklist jsonb not null default '{}'::jsonb check(jsonb_typeof(checklist)='object'),
 notes text check(notes is null or length(notes)<=5000),
 recorded_by uuid not null references auth.users(id) on delete restrict,
 recorded_at timestamptz not null default now(),
 review_requested_at timestamptz,
 review_deadline timestamptz,
 review_reason text,
 finalized_at timestamptz,
 finalized_by uuid references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 constraint rental_vehicle_inspections_contract_business_fkey foreign key(contract_id,business_id)
   references public.rental_contracts(id,business_id) on delete restrict,
 constraint rental_vehicle_inspections_review_state_check check(
  (status in ('recorded','review_expired') and finalized_at is null and finalized_by is null)
  or (status='review_requested' and review_requested_at is not null and review_deadline=review_requested_at+interval '48 hours' and finalized_at is null)
  or (status='finalized' and finalized_at is not null and finalized_by is not null)
 ),
 constraint rental_vehicle_inspections_contract_type_key unique(contract_id,inspection_type),
 constraint rental_vehicle_inspections_id_business_key unique(id,business_id)
);
create index rental_vehicle_inspections_business_status_idx on public.rental_vehicle_inspections(business_id,status,recorded_at desc);
alter table public.rental_vehicle_inspections enable row level security;
alter table public.rental_vehicle_inspections force row level security;
create policy rental_vehicle_inspections_member_select on public.rental_vehicle_inspections
 for select to authenticated using(private.is_business_member(business_id));
revoke all on public.rental_vehicle_inspections from public,anon,authenticated;
grant select on public.rental_vehicle_inspections to authenticated;

create table public.rental_inspection_revisions (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 inspection_id uuid not null,
 revision_number integer not null check(revision_number>0),
 odometer_km integer not null check(odometer_km>=0),
 fuel_percent integer not null check(fuel_percent between 0 and 100),
 checklist jsonb not null check(jsonb_typeof(checklist)='object'),
 notes text,
 revision_reason text not null,
 changed_by uuid not null references auth.users(id) on delete restrict,
 changed_at timestamptz not null default now(),
 constraint rental_inspection_revisions_inspection_business_fkey foreign key(inspection_id,business_id)
   references public.rental_vehicle_inspections(id,business_id) on delete restrict,
 constraint rental_inspection_revisions_number_key unique(inspection_id,revision_number)
);
alter table public.rental_inspection_revisions enable row level security;
alter table public.rental_inspection_revisions force row level security;
create policy rental_inspection_revisions_member_select on public.rental_inspection_revisions
 for select to authenticated using(private.is_business_member(business_id));
revoke all on public.rental_inspection_revisions from public,anon,authenticated;
grant select on public.rental_inspection_revisions to authenticated;

create table public.rental_inspection_reviews (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 inspection_id uuid not null,
 requested_by_customer_id uuid not null,
 reason text not null check(length(btrim(reason)) between 5 and 3000),
 requested_at timestamptz not null default now(),
 deadline_at timestamptz not null,
 resolution text check(resolution is null or length(resolution)<=3000),
 resolved_at timestamptz,
 resolved_by uuid references auth.users(id) on delete restrict,
 status text not null default 'open' check(status in ('open','resolved','expired')),
 constraint rental_inspection_reviews_inspection_business_fkey foreign key(inspection_id,business_id)
   references public.rental_vehicle_inspections(id,business_id) on delete restrict,
 constraint rental_inspection_reviews_customer_business_fkey foreign key(requested_by_customer_id,business_id)
   references public.customers(id,business_id) on delete restrict,
 constraint rental_inspection_reviews_deadline_check check(deadline_at=requested_at+interval '48 hours'),
 constraint rental_inspection_reviews_resolution_check check(
  (status='open' and resolved_at is null and resolved_by is null)
  or (status='resolved' and resolved_at is not null and resolved_by is not null)
  or (status='expired' and resolved_at is not null)
 )
);
create unique index rental_inspection_reviews_one_open_idx on public.rental_inspection_reviews(inspection_id) where status='open';
alter table public.rental_inspection_reviews enable row level security;
alter table public.rental_inspection_reviews force row level security;
create policy rental_inspection_reviews_member_select on public.rental_inspection_reviews
 for select to authenticated using(private.is_business_member(business_id));
revoke all on public.rental_inspection_reviews from public,anon,authenticated;
grant select on public.rental_inspection_reviews to authenticated;

create table public.rental_inspection_evidence (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 inspection_id uuid not null,
 storage_bucket text not null default 'rentflow-vehicle-documents' check(storage_bucket='rentflow-vehicle-documents'),
 storage_path text not null,
 media_type text not null check(media_type in ('image/jpeg','image/png','application/pdf')),
 file_size_bytes bigint not null check(file_size_bytes between 1 and 10485760),
 sha256 text check(sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
 caption text check(caption is null or length(caption)<=500),
 uploaded_by uuid not null references auth.users(id) on delete restrict,
 uploaded_at timestamptz not null default now(),
 constraint rental_inspection_evidence_inspection_business_fkey foreign key(inspection_id,business_id)
   references public.rental_vehicle_inspections(id,business_id) on delete restrict,
 constraint rental_inspection_evidence_path_key unique(storage_bucket,storage_path)
);
alter table public.rental_inspection_evidence enable row level security;
alter table public.rental_inspection_evidence force row level security;
create policy rental_inspection_evidence_member_select on public.rental_inspection_evidence
 for select to authenticated using(private.is_business_member(business_id));
revoke all on public.rental_inspection_evidence from public,anon,authenticated;
grant select on public.rental_inspection_evidence to authenticated;

create table public.rental_contract_protection (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 contract_id uuid not null,
 required boolean not null default false,
 amount numeric(14,2) check(amount is null or amount>=0),
 currency_code char(3) not null default 'MZN',
 terms text check(terms is null or length(terms)<=5000),
 customer_acknowledged_at timestamptz,
 disposition text not null default 'not_applicable' check(disposition in ('not_applicable','pending','returned','applied','retained','disputed')),
 disposition_amount numeric(14,2) check(disposition_amount is null or disposition_amount>=0),
 disposition_note text,
 created_by uuid not null references auth.users(id) on delete restrict,
 updated_at timestamptz not null default now(),
 constraint rental_contract_protection_contract_business_fkey foreign key(contract_id,business_id)
   references public.rental_contracts(id,business_id) on delete restrict,
 constraint rental_contract_protection_contract_key unique(contract_id),
 constraint rental_contract_protection_required_amount_check check(not required or amount is not null)
);
alter table public.rental_contract_protection enable row level security;
alter table public.rental_contract_protection force row level security;
create policy rental_contract_protection_member_select on public.rental_contract_protection
 for select to authenticated using(private.is_business_member(business_id));
revoke all on public.rental_contract_protection from public,anon,authenticated;
grant select on public.rental_contract_protection to authenticated;

create table public.rental_incidents (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 contract_id uuid not null,
 inspection_id uuid,
 category text not null check(category in ('damage','accident','theft','late_return','traffic_fine','mechanical','documentation','other')),
 severity text not null default 'medium' check(severity in ('low','medium','high','critical')),
 status text not null default 'open' check(status in ('open','under_review','resolved','closed')),
 title text not null check(length(btrim(title)) between 3 and 180),
 description text not null check(length(btrim(description)) between 5 and 5000),
 occurred_at timestamptz not null,
 reported_by uuid not null references auth.users(id) on delete restrict,
 resolution text,
 resolved_at timestamptz,
 resolved_by uuid references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint rental_incidents_contract_business_fkey foreign key(contract_id,business_id)
   references public.rental_contracts(id,business_id) on delete restrict,
 constraint rental_incidents_inspection_business_fkey foreign key(inspection_id,business_id)
   references public.rental_vehicle_inspections(id,business_id) on delete restrict
);
create index rental_incidents_business_status_idx on public.rental_incidents(business_id,status,occurred_at desc);
alter table public.rental_incidents enable row level security;
alter table public.rental_incidents force row level security;
create policy rental_incidents_member_select on public.rental_incidents
 for select to authenticated using(private.is_business_member(business_id));
revoke all on public.rental_incidents from public,anon,authenticated;
grant select on public.rental_incidents to authenticated;

-- Business-authenticated inspection creation.
create or replace function private.record_rental_vehicle_inspection(p_contract_id uuid,p_type text,p_odometer integer,p_fuel integer,p_checklist jsonb,p_notes text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_contract public.rental_contracts%rowtype; v_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_contract from public.rental_contracts where id=p_contract_id for update;
 if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if v_contract.status<>'issued' or p_type not in ('handover','return') or p_odometer<0 or p_fuel not between 0 and 100 or jsonb_typeof(p_checklist)<>'object' or length(coalesce(p_notes,''))>5000 then
  raise exception 'Invalid inspection data or contract state' using errcode='22023';
 end if;
 insert into public.rental_vehicle_inspections(business_id,contract_id,inspection_type,odometer_km,fuel_percent,checklist,notes,recorded_by)
 values(v_contract.business_id,v_contract.id,p_type,p_odometer,p_fuel,p_checklist,nullif(btrim(p_notes),''),auth.uid()) returning id into v_id;
 return v_id;
end $$;
create or replace function public.record_rental_vehicle_inspection(p_contract_id uuid,p_type text,p_odometer integer,p_fuel integer,p_checklist jsonb,p_notes text default null)
returns uuid language sql security invoker set search_path='' as $$ select private.record_rental_vehicle_inspection($1,$2,$3,$4,$5,$6); $$;
revoke all on function private.record_rental_vehicle_inspection(uuid,text,integer,integer,jsonb,text) from public,anon,authenticated;
grant execute on function private.record_rental_vehicle_inspection(uuid,text,integer,integer,jsonb,text) to authenticated;
revoke all on function public.record_rental_vehicle_inspection(uuid,text,integer,integer,jsonb,text) from public,anon;
grant execute on function public.record_rental_vehicle_inspection(uuid,text,integer,integer,jsonb,text) to authenticated;

-- One-time access link. Only the hash is persisted; raw token is returned once to the creator.
create or replace function private.create_rental_customer_access_link(p_contract_id uuid,p_token_hash text,p_expires_at timestamptz)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_contract public.rental_contracts%rowtype; v_customer uuid; v_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_contract from public.rental_contracts where id=p_contract_id;
 if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 select customer_id into v_customer from public.reservations where id=v_contract.reservation_id and business_id=v_contract.business_id;
 if v_customer is null then raise exception 'Contract has no linked customer' using errcode='22023'; end if;
 if p_token_hash !~ '^[0-9a-f]{64}$' or p_expires_at<=now() or p_expires_at>now()+interval '30 days' then raise exception 'Invalid access link expiry or hash' using errcode='22023'; end if;
 insert into public.rental_customer_access_links(business_id,contract_id,customer_id,token_hash,expires_at,created_by)
 values(v_contract.business_id,v_contract.id,v_customer,p_token_hash,p_expires_at,auth.uid()) returning id into v_id;
 return v_id;
end $$;
create or replace function public.create_rental_customer_access_link(p_contract_id uuid,p_token_hash text,p_expires_at timestamptz)
returns uuid language sql security invoker set search_path='' as $$ select private.create_rental_customer_access_link($1,$2,$3); $$;
revoke all on function private.create_rental_customer_access_link(uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function private.create_rental_customer_access_link(uuid,text,timestamptz) to authenticated;
revoke all on function public.create_rental_customer_access_link(uuid,text,timestamptz) from public,anon;
grant execute on function public.create_rental_customer_access_link(uuid,text,timestamptz) to authenticated;

create or replace function private.get_rental_customer_portal(p_token text)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_link public.rental_customer_access_links%rowtype; v_contract public.rental_contracts%rowtype; v_result jsonb;
begin
 if p_token is null or length(p_token)<32 then raise exception 'Invalid or expired access link' using errcode='42501'; end if;
 select * into v_link from public.rental_customer_access_links
 where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and revoked_at is null and expires_at>now()
 for update;
 if not found then raise exception 'Invalid or expired access link' using errcode='42501'; end if;
 select * into v_contract from public.rental_contracts where id=v_link.contract_id and business_id=v_link.business_id;
 if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
 update public.rental_customer_access_links set last_used_at=now() where id=v_link.id;
 select jsonb_build_object(
  'contract',jsonb_build_object('id',v_contract.id,'contract_number',v_contract.contract_number,'status',v_contract.status,
    'snapshot',v_contract.snapshot,'document_title',v_contract.document_title,'document_body',v_contract.document_body,
    'document_hash',v_contract.document_hash,'issued_at',v_contract.issued_at,'current_version',v_contract.current_version),
  'inspections',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'inspection_type',i.inspection_type,'status',i.status,
    'odometer_km',i.odometer_km,'fuel_percent',i.fuel_percent,'checklist',i.checklist,'notes',i.notes,
    'recorded_at',i.recorded_at,'review_deadline',i.review_deadline,
    'evidence',coalesce((select jsonb_agg(jsonb_build_object('caption',e.caption,'media_type',e.media_type,'uploaded_at',e.uploaded_at)) from public.rental_inspection_evidence e where e.inspection_id=i.id),'[]'::jsonb))
    order by i.recorded_at) from public.rental_vehicle_inspections i where i.contract_id=v_contract.id),'[]'::jsonb)
 ) into v_result;
 return v_result;
end $$;
create or replace function public.get_rental_customer_portal(p_token text)
returns jsonb language sql security invoker set search_path='' as $$ select private.get_rental_customer_portal($1); $$;
revoke all on function private.get_rental_customer_portal(text) from public,anon,authenticated;
grant execute on function private.get_rental_customer_portal(text) to anon,authenticated;
revoke all on function public.get_rental_customer_portal(text) from public;
grant execute on function public.get_rental_customer_portal(text) to anon,authenticated;

create or replace function private.request_rental_inspection_review(p_inspection_id uuid,p_token text,p_reason text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_inspection public.rental_vehicle_inspections%rowtype; v_link public.rental_customer_access_links%rowtype; v_customer uuid; v_review uuid; v_now timestamptz:=now();
begin
 if p_token is null or length(p_token)<32 then raise exception 'Customer access denied' using errcode='42501'; end if;
 select * into v_inspection from public.rental_vehicle_inspections where id=p_inspection_id for update;
 if not found then raise exception 'Inspection not found' using errcode='P0002'; end if;
 select * into v_link from public.rental_customer_access_links
 where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and contract_id=v_inspection.contract_id
 and business_id=v_inspection.business_id and revoked_at is null and expires_at>v_now;
 if not found then raise exception 'Customer access denied' using errcode='42501'; end if;
 v_customer:=v_link.customer_id;
 if p_reason is null or length(btrim(p_reason)) not between 5 and 3000 then raise exception 'Review reason is required' using errcode='22023'; end if;
 if v_inspection.status not in ('recorded','review_expired','finalized') then raise exception 'Review already open' using errcode='23505'; end if;
 update public.rental_vehicle_inspections set status='review_requested',review_requested_at=v_now,review_deadline=v_now+interval '48 hours',review_reason=btrim(p_reason),finalized_at=null,finalized_by=null where id=p_inspection_id;
 insert into public.rental_inspection_reviews(business_id,inspection_id,requested_by_customer_id,reason,requested_at,deadline_at)
 values(v_inspection.business_id,p_inspection_id,v_customer,btrim(p_reason),v_now,v_now+interval '48 hours') returning id into v_review;
 update public.rental_customer_access_links set last_used_at=v_now where id=v_link.id;
 return v_review;
end $$;
create or replace function public.request_rental_inspection_review(p_inspection_id uuid,p_token text,p_reason text)
returns uuid language sql security invoker set search_path='' as $$ select private.request_rental_inspection_review($1,$2,$3); $$;
revoke all on function private.request_rental_inspection_review(uuid,text,text) from public,anon,authenticated;
grant execute on function private.request_rental_inspection_review(uuid,text,text) to anon,authenticated;
revoke all on function public.request_rental_inspection_review(uuid,text,text) from public;
grant execute on function public.request_rental_inspection_review(uuid,text,text) to anon,authenticated;

create or replace function private.finalize_rental_inspection_review(p_inspection_id uuid,p_odometer integer,p_fuel integer,p_checklist jsonb,p_notes text,p_resolution text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_inspection public.rental_vehicle_inspections%rowtype; v_next integer; v_revision uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_inspection from public.rental_vehicle_inspections where id=p_inspection_id for update;
 if not found then raise exception 'Inspection not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_inspection.business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if v_inspection.status<>'review_requested' or v_inspection.review_deadline<=now() then raise exception 'Review window expired or not open' using errcode='22023'; end if;
 if p_odometer<0 or p_fuel not between 0 and 100 or jsonb_typeof(p_checklist)<>'object' or p_resolution is null or length(btrim(p_resolution))<5 then raise exception 'Invalid final inspection data' using errcode='22023'; end if;
 select coalesce(max(revision_number),0)+1 into v_next from public.rental_inspection_revisions where inspection_id=p_inspection_id;
 insert into public.rental_inspection_revisions(business_id,inspection_id,revision_number,odometer_km,fuel_percent,checklist,notes,revision_reason,changed_by)
 values(v_inspection.business_id,p_inspection_id,v_next,p_odometer,p_fuel,p_checklist,nullif(btrim(p_notes),''),btrim(p_resolution),auth.uid()) returning id into v_revision;
 -- The original inspection row and evidence are deliberately not overwritten.
 update public.rental_vehicle_inspections set status='finalized',finalized_at=now(),finalized_by=auth.uid() where id=p_inspection_id;
 update public.rental_inspection_reviews set status='resolved',resolution=btrim(p_resolution),resolved_at=now(),resolved_by=auth.uid()
 where inspection_id=p_inspection_id and status='open';
 return v_revision;
end $$;
create or replace function public.finalize_rental_inspection_review(p_inspection_id uuid,p_odometer integer,p_fuel integer,p_checklist jsonb,p_notes text,p_resolution text)
returns uuid language sql security invoker set search_path='' as $$ select private.finalize_rental_inspection_review($1,$2,$3,$4,$5,$6); $$;
revoke all on function private.finalize_rental_inspection_review(uuid,integer,integer,jsonb,text,text) from public,anon,authenticated;
grant execute on function private.finalize_rental_inspection_review(uuid,integer,integer,jsonb,text,text) to authenticated;
revoke all on function public.finalize_rental_inspection_review(uuid,integer,integer,jsonb,text,text) from public,anon;
grant execute on function public.finalize_rental_inspection_review(uuid,integer,integer,jsonb,text,text) to authenticated;

create or replace function private.expire_rental_inspection_reviews()
returns integer language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_count integer;
begin
 update public.rental_inspection_reviews set status='expired',resolved_at=now() where status='open' and deadline_at<=now();
 get diagnostics v_count=row_count;
 update public.rental_vehicle_inspections i set status='review_expired'
 where i.status='review_requested' and i.review_deadline<=now()
 and exists(select 1 from public.rental_inspection_reviews r where r.inspection_id=i.id and r.status='expired');
 return v_count;
end $$;
revoke all on function private.expire_rental_inspection_reviews() from public,anon,authenticated;

create or replace function private.create_rental_incident(p_contract_id uuid,p_inspection_id uuid,p_category text,p_severity text,p_title text,p_description text,p_occurred_at timestamptz)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_contract public.rental_contracts%rowtype; v_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_contract from public.rental_contracts where id=p_contract_id;
 if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if p_category not in ('damage','accident','theft','late_return','traffic_fine','mechanical','documentation','other') or p_severity not in ('low','medium','high','critical')
 or length(btrim(p_title)) not between 3 and 180 or length(btrim(p_description)) not between 5 and 5000 or p_occurred_at is null then raise exception 'Invalid incident data' using errcode='22023'; end if;
 if p_inspection_id is not null and not exists(select 1 from public.rental_vehicle_inspections where id=p_inspection_id and contract_id=p_contract_id and business_id=v_contract.business_id) then raise exception 'Inspection does not belong to contract' using errcode='22023'; end if;
 insert into public.rental_incidents(business_id,contract_id,inspection_id,category,severity,title,description,occurred_at,reported_by)
 values(v_contract.business_id,p_contract_id,p_inspection_id,p_category,p_severity,btrim(p_title),btrim(p_description),p_occurred_at,auth.uid()) returning id into v_id;
 return v_id;
end $$;
create or replace function public.create_rental_incident(p_contract_id uuid,p_inspection_id uuid,p_category text,p_severity text,p_title text,p_description text,p_occurred_at timestamptz)
returns uuid language sql security invoker set search_path='' as $$ select private.create_rental_incident($1,$2,$3,$4,$5,$6,$7); $$;
revoke all on function private.create_rental_incident(uuid,uuid,text,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function private.create_rental_incident(uuid,uuid,text,text,text,text,timestamptz) to authenticated;
revoke all on function public.create_rental_incident(uuid,uuid,text,text,text,text,timestamptz) from public,anon;
grant execute on function public.create_rental_incident(uuid,uuid,text,text,text,text,timestamptz) to authenticated;

create or replace function private.save_rental_contract_protection(p_contract_id uuid,p_required boolean,p_amount numeric,p_terms text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_contract public.rental_contracts%rowtype; v_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_contract from public.rental_contracts where id=p_contract_id;
 if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if p_required and (p_amount is null or p_amount<0) or (p_amount is not null and p_amount<0) or length(coalesce(p_terms,''))>5000 then raise exception 'Invalid protection terms' using errcode='22023'; end if;
 insert into public.rental_contract_protection(business_id,contract_id,required,amount,terms,created_by,disposition)
 values(v_contract.business_id,v_contract.id,p_required,p_amount,nullif(btrim(p_terms),''),auth.uid(),case when p_required then 'pending' else 'not_applicable' end)
 on conflict(contract_id) do update set required=excluded.required,amount=excluded.amount,terms=excluded.terms,updated_at=now()
 returning id into v_id;
 return v_id;
end $$;
create or replace function public.save_rental_contract_protection(p_contract_id uuid,p_required boolean,p_amount numeric,p_terms text)
returns uuid language sql security invoker set search_path='' as $$ select private.save_rental_contract_protection($1,$2,$3,$4); $$;
revoke all on function private.save_rental_contract_protection(uuid,boolean,numeric,text) from public,anon,authenticated;
grant execute on function private.save_rental_contract_protection(uuid,boolean,numeric,text) to authenticated;
revoke all on function public.save_rental_contract_protection(uuid,boolean,numeric,text) from public,anon;
grant execute on function public.save_rental_contract_protection(uuid,boolean,numeric,text) to authenticated;

-- Evidence objects are stored under business/contracts/contract/inspections/inspection/filename.
create policy rentflow_contract_evidence_insert on storage.objects for insert to authenticated
 with check(bucket_id='rentflow-vehicle-documents' and split_part(name,'/',2)='contracts' and exists(
  select 1 from public.rental_contracts c where c.id::text=split_part(name,'/',3) and c.business_id::text=split_part(name,'/',1)
  and private.has_business_role(c.business_id,array['owner','admin','manager','operations'])));
create policy rentflow_contract_evidence_select on storage.objects for select to authenticated
 using(bucket_id='rentflow-vehicle-documents' and split_part(name,'/',2)='contracts' and exists(
  select 1 from public.rental_contracts c where c.id::text=split_part(name,'/',3) and c.business_id::text=split_part(name,'/',1)
  and private.is_business_member(c.business_id)));
create policy rentflow_contract_evidence_delete on storage.objects for delete to authenticated
 using(bucket_id='rentflow-vehicle-documents' and split_part(name,'/',2)='contracts' and exists(
  select 1 from public.rental_contracts c where c.id::text=split_part(name,'/',3) and c.business_id::text=split_part(name,'/',1)
  and private.has_business_role(c.business_id,array['owner','admin'])));

create or replace function private.register_rental_inspection_evidence(p_inspection_id uuid,p_storage_path text,p_media_type text,p_size bigint,p_sha256 text,p_caption text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_inspection public.rental_vehicle_inspections%rowtype; v_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_inspection from public.rental_vehicle_inspections where id=p_inspection_id;
 if not found then raise exception 'Inspection not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_inspection.business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if p_storage_path not like v_inspection.business_id::text||'/contracts/'||v_inspection.contract_id::text||'/inspections/'||v_inspection.id::text||'/%'
 or p_media_type not in ('image/jpeg','image/png','application/pdf') or p_size not between 1 and 10485760
 or (p_sha256 is not null and p_sha256 !~ '^[0-9a-f]{64}$') or length(coalesce(p_caption,''))>500 then raise exception 'Invalid evidence metadata' using errcode='22023'; end if;
 if not exists(select 1 from storage.objects where bucket_id='rentflow-vehicle-documents' and name=p_storage_path) then raise exception 'Evidence object not found' using errcode='P0002'; end if;
 insert into public.rental_inspection_evidence(business_id,inspection_id,storage_path,media_type,file_size_bytes,sha256,caption,uploaded_by)
 values(v_inspection.business_id,v_inspection.id,p_storage_path,p_media_type,p_size,p_sha256,nullif(btrim(p_caption),''),auth.uid()) returning id into v_id;
 return v_id;
end $$;
create or replace function public.register_rental_inspection_evidence(p_inspection_id uuid,p_storage_path text,p_media_type text,p_size bigint,p_sha256 text,p_caption text)
returns uuid language sql security invoker set search_path='' as $$ select private.register_rental_inspection_evidence($1,$2,$3,$4,$5,$6); $$;
revoke all on function private.register_rental_inspection_evidence(uuid,text,text,bigint,text,text) from public,anon,authenticated;
grant execute on function private.register_rental_inspection_evidence(uuid,text,text,bigint,text,text) to authenticated;
revoke all on function public.register_rental_inspection_evidence(uuid,text,text,bigint,text,text) from public,anon;
grant execute on function public.register_rental_inspection_evidence(uuid,text,text,bigint,text,text) to authenticated;

create trigger rental_vehicle_inspections_audit after insert or update on public.rental_vehicle_inspections
 for each row execute function private.audit_operational_record();
create trigger rental_incidents_updated_at before update on public.rental_incidents
 for each row execute function private.set_updated_at();
create trigger rental_incidents_audit after insert or update on public.rental_incidents
 for each row execute function private.audit_operational_record();
create trigger rental_contract_protection_updated_at before update on public.rental_contract_protection
 for each row execute function private.set_updated_at();



-- Customer portal also exposes append-only final revisions, without exposing internal IDs or unrelated customer data.
create or replace function private.get_rental_customer_portal(p_token text)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $
declare v_link public.rental_customer_access_links%rowtype; v_contract public.rental_contracts%rowtype; v_result jsonb;
begin
 if p_token is null or length(p_token)<32 then raise exception 'Invalid or expired access link' using errcode='42501'; end if;
 select * into v_link from public.rental_customer_access_links
 where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and revoked_at is null and expires_at>now()
 for update;
 if not found then raise exception 'Invalid or expired access link' using errcode='42501'; end if;
 select * into v_contract from public.rental_contracts where id=v_link.contract_id and business_id=v_link.business_id;
 if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
 update public.rental_customer_access_links set last_used_at=now() where id=v_link.id;
 select jsonb_build_object(
  'contract',jsonb_build_object('id',v_contract.id,'contract_number',v_contract.contract_number,'status',v_contract.status,
    'snapshot',v_contract.snapshot,'document_title',v_contract.document_title,'document_body',v_contract.document_body,
    'document_hash',v_contract.document_hash,'issued_at',v_contract.issued_at,'current_version',v_contract.current_version),
  'inspections',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'inspection_type',i.inspection_type,'status',i.status,
    'odometer_km',i.odometer_km,'fuel_percent',i.fuel_percent,'checklist',i.checklist,'notes',i.notes,
    'recorded_at',i.recorded_at,'review_deadline',i.review_deadline,
    'evidence',coalesce((select jsonb_agg(jsonb_build_object('caption',e.caption,'media_type',e.media_type,'uploaded_at',e.uploaded_at)) from public.rental_inspection_evidence e where e.inspection_id=i.id),'[]'::jsonb),
    'revisions',coalesce((select jsonb_agg(jsonb_build_object('revision_number',r.revision_number,'odometer_km',r.odometer_km,'fuel_percent',r.fuel_percent,'checklist',r.checklist,'notes',r.notes,'revision_reason',r.revision_reason,'changed_at',r.changed_at) order by r.revision_number) from public.rental_inspection_revisions r where r.inspection_id=i.id),'[]'::jsonb))
    order by i.recorded_at) from public.rental_vehicle_inspections i where i.contract_id=v_contract.id),'[]'::jsonb)
 ) into v_result;
 return v_result;
end $;
revoke all on function private.get_rental_customer_portal(text) from public,anon,authenticated;
grant execute on function private.get_rental_customer_portal(text) to anon,authenticated;

-- Bind a published, business-owned template revision to the immutable issued contract snapshot.
create or replace function private.issue_rental_contract_from_template(p_contract_id uuid,p_template_version_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_contract public.rental_contracts%rowtype; v_template public.rental_contract_template_versions%rowtype; v_user uuid:=auth.uid(); v_body text; v_content jsonb; v_version uuid; v_next integer; v_customer text; v_vehicle text;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_contract from public.rental_contracts where id=p_contract_id for update;
 if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if v_contract.status<>'draft' then raise exception 'Only draft contracts can be issued' using errcode='22023'; end if;
 select * into v_template from public.rental_contract_template_versions where id=p_template_version_id and business_id=v_contract.business_id;
 if not found then raise exception 'Template version not found for this business' using errcode='P0002'; end if;
 v_customer:=coalesce(v_contract.snapshot #>> '{customer,full_name}','');
 v_vehicle:=concat_ws(' ',v_contract.snapshot #>> '{vehicle,make}',v_contract.snapshot #>> '{vehicle,model}');
 v_body:=v_template.body;
 v_body:=replace(v_body,'{{contract_number}}',v_contract.contract_number);
 v_body:=replace(v_body,'{{customer_name}}',v_customer);
 v_body:=replace(v_body,'{{vehicle}}',v_vehicle);
 v_body:=replace(v_body,'{{vehicle_registration}}',coalesce(v_contract.snapshot #>> '{vehicle,registration_number}',''));
 v_body:=replace(v_body,'{{start_at}}',coalesce(v_contract.snapshot #>> '{period,start_at}',''));
 v_body:=replace(v_body,'{{end_at}}',coalesce(v_contract.snapshot #>> '{period,end_at}',''));
 v_body:=replace(v_body,'{{total_amount}}',coalesce(v_contract.snapshot #>> '{financial,total_amount}',''));
 v_body:=replace(v_body,'{{currency_code}}',coalesce(v_contract.snapshot #>> '{financial,currency_code}','MZN'));
 v_content:=jsonb_build_object('snapshot',v_contract.snapshot,'template_version_id',v_template.id,'template_version',v_template.version_number,'title',v_template.title,'body',v_body);
 v_next:=coalesce(v_contract.current_version,0)+1;
 insert into public.rental_contract_versions(business_id,contract_id,version_number,content,content_hash,issued_by)
 values(v_contract.business_id,v_contract.id,v_next,v_content,encode(extensions.digest(v_content::text,'sha256'),'hex'),v_user) returning id into v_version;
 update public.rental_contracts set status='issued',issued_at=now(),current_version=v_next,template_version_id=v_template.id,
 document_title=v_template.title,document_body=v_body,document_hash=encode(extensions.digest(v_content::text,'sha256'),'hex')
 where id=v_contract.id;
 return v_version;
end $$;
create or replace function public.issue_rental_contract_from_template(p_contract_id uuid,p_template_version_id uuid)
returns uuid language sql security invoker set search_path='' as $$ select private.issue_rental_contract_from_template($1,$2); $$;
revoke all on function private.issue_rental_contract_from_template(uuid,uuid) from public,anon,authenticated;
grant execute on function private.issue_rental_contract_from_template(uuid,uuid) to authenticated;
revoke all on function public.issue_rental_contract_from_template(uuid,uuid) from public,anon;
grant execute on function public.issue_rental_contract_from_template(uuid,uuid) to authenticated;
