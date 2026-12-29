-- M7: Super Admin document library. Files and manual records are stored for
-- direct manual use; there is deliberately no review/approval workflow.
create table public.platform_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 2 and 180),
  category text not null check (category in ('contract','legal','tax','policy','operations','form','guide','reference','other')),
  usage_context text not null check (usage_context in ('general','contract_generation','internal_operations','business_onboarding','tax_management','compliance')),
  description text,
  reference_code text,
  content_text text,
  reference_url text,
  file_path text,
  original_filename text,
  mime_type text,
  size_bytes bigint,
  status text not null default 'active' check (status in ('active','archived')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint platform_documents_payload_check check (
    file_path is not null or nullif(btrim(content_text),'') is not null or nullif(btrim(reference_url),'') is not null
  ),
  constraint platform_documents_file_metadata_check check (
    (file_path is null and original_filename is null and mime_type is null and size_bytes is null)
    or
    (file_path is not null and original_filename is not null and mime_type is not null and size_bytes > 0)
  )
);
create index platform_documents_category_status_idx
  on public.platform_documents(category,status,updated_at desc);
create index platform_documents_usage_idx
  on public.platform_documents(usage_context,status,updated_at desc);

alter table public.platform_documents enable row level security;
alter table public.platform_documents force row level security;
revoke all on table public.platform_documents from public,anon,authenticated;
grant select,insert,update,delete on table public.platform_documents to authenticated;
create policy platform_documents_super_admin_all on public.platform_documents
  for all to authenticated
  using (public.is_global_admin())
  with check (public.is_global_admin());

create trigger platform_documents_set_updated_at
  before update on public.platform_documents
  for each row execute function private.set_updated_at();
create trigger platform_documents_governance_audit
  after insert or update or delete on public.platform_documents
  for each row execute function private.audit_operational_record();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
  'rentflow-platform-documents',
  'rentflow-platform-documents',
  false,
  26214400,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
    'image/jpeg',
    'image/png'
  ]
)
on conflict (id) do update set
  public=false,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists platform_documents_storage_admin_select on storage.objects;
create policy platform_documents_storage_admin_select on storage.objects
  for select to authenticated
  using (bucket_id='rentflow-platform-documents' and public.is_global_admin());
drop policy if exists platform_documents_storage_admin_insert on storage.objects;
create policy platform_documents_storage_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id='rentflow-platform-documents' and public.is_global_admin());
drop policy if exists platform_documents_storage_admin_delete on storage.objects;
create policy platform_documents_storage_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id='rentflow-platform-documents' and public.is_global_admin());

comment on table public.platform_documents is
  'Super Admin document library for manual upload, manual text entry and selector-based classification. No review or approval workflow.';
