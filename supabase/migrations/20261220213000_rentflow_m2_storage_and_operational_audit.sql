-- RentFlow M2 — private vehicle document storage and operational audit trail.
-- Incremental migration. Review and apply only after explicit database approval.

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('rentflow-vehicle-documents','rentflow-vehicle-documents',false,10485760,
  array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set
  public=false,
  file_size_limit=10485760,
  allowed_mime_types=excluded.allowed_mime_types;

create policy rentflow_vehicle_docs_select on storage.objects
for select to authenticated
using (
  bucket_id='rentflow-vehicle-documents'
  and private.is_business_member(((storage.foldername(name))[1])::uuid)
);

create policy rentflow_vehicle_docs_insert on storage.objects
for insert to authenticated
with check (
  bucket_id='rentflow-vehicle-documents'
  and (storage.foldername(name))[1] is not null
  and private.has_business_role(((storage.foldername(name))[1])::uuid,array['owner','admin','manager','operations'])
);

create policy rentflow_vehicle_docs_update on storage.objects
for update to authenticated
using (
  bucket_id='rentflow-vehicle-documents'
  and private.has_business_role(((storage.foldername(name))[1])::uuid,array['owner','admin','manager','operations'])
)
with check (
  bucket_id='rentflow-vehicle-documents'
  and private.has_business_role(((storage.foldername(name))[1])::uuid,array['owner','admin','manager','operations'])
);

create policy rentflow_vehicle_docs_delete on storage.objects
for delete to authenticated
using (
  bucket_id='rentflow-vehicle-documents'
  and private.has_business_role(((storage.foldername(name))[1])::uuid,array['owner','admin'])
);

create or replace function private.audit_m2_row()
returns trigger
language plpgsql
security definer
set search_path='pg_catalog'
as $$
declare
  v_business_id uuid;
  v_entity_id text;
  v_before jsonb;
  v_after jsonb;
  v_action text;
begin
  if tg_op='DELETE' then
    v_business_id:=old.business_id;
    v_entity_id:=old.id::text;
    v_before:=to_jsonb(old);
    v_after:=null;
    v_action:=lower(tg_table_name)||'.deleted';
  elsif tg_op='INSERT' then
    v_business_id:=new.business_id;
    v_entity_id:=new.id::text;
    v_before:=null;
    v_after:=to_jsonb(new);
    v_action:=lower(tg_table_name)||'.created';
  else
    v_business_id:=new.business_id;
    v_entity_id:=new.id::text;
    v_before:=to_jsonb(old);
    v_after:=to_jsonb(new);
    v_action:=lower(tg_table_name)||'.updated';
  end if;
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,before_data,after_data,metadata)
  values(v_business_id,(select auth.uid()),left(v_action,120),tg_table_name,v_entity_id,v_before,v_after,
    jsonb_build_object('source','database_trigger'));
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.audit_m2_row() from public,anon,authenticated;

drop trigger if exists vehicles_audit_row on public.vehicles;
create trigger vehicles_audit_row after insert or update or delete on public.vehicles
for each row execute function private.audit_m2_row();

drop trigger if exists vehicle_documents_audit_row on public.vehicle_documents;
create trigger vehicle_documents_audit_row after insert or update or delete on public.vehicle_documents
for each row execute function private.audit_m2_row();

drop trigger if exists customers_audit_row on public.customers;
create trigger customers_audit_row after insert or update or delete on public.customers
for each row execute function private.audit_m2_row();

drop trigger if exists reservations_audit_row on public.reservations;
create trigger reservations_audit_row after insert or update or delete on public.reservations
for each row execute function private.audit_m2_row();

drop trigger if exists reservation_extensions_audit_row on public.reservation_extensions;
create trigger reservation_extensions_audit_row after insert or update or delete on public.reservation_extensions
for each row execute function private.audit_m2_row();
