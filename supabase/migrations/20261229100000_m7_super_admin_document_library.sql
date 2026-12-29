create table if not exists public.rental_platform_documents (
 id uuid primary key default gen_random_uuid(), title text not null check(length(btrim(title)) between 2 and 180),
 category text not null check(category in ('contract','policy','guide','form','tax','other')), description text not null default '',
 source_type text not null check(source_type in ('upload','manual')), storage_path text, media_type text, file_size bigint,
 content_text text, status text not null default 'active' check(status in ('active','archived')),
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint platform_document_source_shape check((source_type='upload' and storage_path is not null and content_text is null) or (source_type='manual' and storage_path is null and content_text is not null))
);
create index if not exists rental_platform_documents_category_status_idx on public.rental_platform_documents(category,status,created_at desc);
alter table public.rental_platform_documents enable row level security;
drop policy if exists rental_platform_documents_super_admin_all on public.rental_platform_documents;
create policy rental_platform_documents_super_admin_all on public.rental_platform_documents for all to authenticated using(public.is_global_admin()) with check(public.is_global_admin());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('rentflow-platform-documents','rentflow-platform-documents',false,20971520,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain','image/jpeg','image/png']) on conflict(id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists rentflow_platform_documents_super_admin_select on storage.objects;
create policy rentflow_platform_documents_super_admin_select on storage.objects for select to authenticated using(bucket_id='rentflow-platform-documents' and public.is_global_admin());
drop policy if exists rentflow_platform_documents_super_admin_insert on storage.objects;
create policy rentflow_platform_documents_super_admin_insert on storage.objects for insert to authenticated with check(bucket_id='rentflow-platform-documents' and public.is_global_admin());
drop policy if exists rentflow_platform_documents_super_admin_update on storage.objects;
create policy rentflow_platform_documents_super_admin_update on storage.objects for update to authenticated using(bucket_id='rentflow-platform-documents' and public.is_global_admin()) with check(bucket_id='rentflow-platform-documents' and public.is_global_admin());
drop policy if exists rentflow_platform_documents_super_admin_delete on storage.objects;
create policy rentflow_platform_documents_super_admin_delete on storage.objects for delete to authenticated using(bucket_id='rentflow-platform-documents' and public.is_global_admin());
