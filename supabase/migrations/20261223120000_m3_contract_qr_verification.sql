-- M3 QR verification registry. Code-only until separately authorised for remote application.
create table public.rental_contract_certificates (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 contract_id uuid not null,
 certificate_code text not null unique,
 token_hash text not null unique check(token_hash ~ '^[0-9a-f]{64}$'),
 document_hash text not null check(document_hash ~ '^[0-9a-f]{64}$'),
 status text not null default 'active' check(status in ('active','revoked')),
 issued_by uuid not null references auth.users(id) on delete restrict,
 issued_at timestamptz not null default now(),
 revoked_by uuid references auth.users(id) on delete restrict,
 revoked_at timestamptz,
 constraint rental_contract_certificates_contract_business_fkey
  foreign key(contract_id,business_id) references public.rental_contracts(id,business_id) on delete restrict,
 constraint rental_contract_certificates_revocation_check
  check((status='active' and revoked_at is null and revoked_by is null) or (status='revoked' and revoked_at is not null))
);
create unique index rental_contract_certificates_one_active_idx
 on public.rental_contract_certificates(contract_id) where status='active';
create index rental_contract_certificates_business_issued_idx
 on public.rental_contract_certificates(business_id,issued_at desc);
create trigger rental_contract_certificates_audit after insert or update on public.rental_contract_certificates
 for each row execute function private.audit_operational_record();
alter table public.rental_contract_certificates enable row level security;
alter table public.rental_contract_certificates force row level security;
create policy rental_contract_certificates_member_select on public.rental_contract_certificates
 for select to authenticated using(private.is_business_member(business_id));
revoke all on public.rental_contract_certificates from public,anon,authenticated;
grant select on public.rental_contract_certificates to authenticated;

create or replace function private.issue_rental_contract_certificate(p_contract_id uuid)
returns text language plpgsql security definer set search_path=pg_catalog
as $$
declare v_contract public.rental_contracts%rowtype; v_token text; v_hash text;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_contract from public.rental_contracts where id=p_contract_id for update;
 if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_contract.business_id,array['owner','admin','manager']) then
  raise exception 'Business permission denied' using errcode='42501';
 end if;
 if v_contract.status<>'issued' then
  raise exception 'Only issued contracts can be certified' using errcode='22023';
 end if;
 if v_contract.document_hash is null then
  select content_hash into v_contract.document_hash
   from public.rental_contract_versions
   where contract_id=v_contract.id and business_id=v_contract.business_id
   order by version_number desc limit 1;
 end if;
 if v_contract.document_hash is null then
  raise exception 'Issued contract has no immutable document fingerprint' using errcode='22023';
 end if;
 update public.rental_contracts set document_hash=v_contract.document_hash where id=v_contract.id and document_hash is null;
 update public.rental_contract_certificates set status='revoked',revoked_at=now(),revoked_by=auth.uid()
  where contract_id=p_contract_id and status='active';
 v_token:=encode(extensions.gen_random_bytes(32),'hex');
 v_hash:=encode(extensions.digest(v_token,'sha256'),'hex');
 insert into public.rental_contract_certificates(business_id,contract_id,certificate_code,token_hash,document_hash,issued_by)
 values(v_contract.business_id,v_contract.id,'RFC-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),v_hash,v_contract.document_hash,auth.uid());
 return v_token;
end $$;
revoke all on function private.issue_rental_contract_certificate(uuid) from public,anon,authenticated;
grant execute on function private.issue_rental_contract_certificate(uuid) to authenticated;
create or replace function public.issue_rental_contract_certificate(p_contract_id uuid)
returns text language sql security invoker set search_path=''
as $$ select private.issue_rental_contract_certificate(p_contract_id); $$;
revoke all on function public.issue_rental_contract_certificate(uuid) from public,anon;
grant execute on function public.issue_rental_contract_certificate(uuid) to authenticated;

create or replace function private.revoke_rental_contract_certificate(p_contract_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog
as $$
declare v_business uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select business_id into v_business from public.rental_contracts where id=p_contract_id;
 if v_business is null then raise exception 'Contract not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_business,array['owner','admin','manager']) then
  raise exception 'Business permission denied' using errcode='42501';
 end if;
 update public.rental_contract_certificates set status='revoked',revoked_at=now(),revoked_by=auth.uid()
  where contract_id=p_contract_id and status='active';
 return found;
end $$;
revoke all on function private.revoke_rental_contract_certificate(uuid) from public,anon,authenticated;
grant execute on function private.revoke_rental_contract_certificate(uuid) to authenticated;
create or replace function public.revoke_rental_contract_certificate(p_contract_id uuid)
returns boolean language sql security invoker set search_path=''
as $$ select private.revoke_rental_contract_certificate(p_contract_id); $$;
revoke all on function public.revoke_rental_contract_certificate(uuid) from public,anon;
grant execute on function public.revoke_rental_contract_certificate(uuid) to authenticated;

create or replace function private.verify_rental_contract_certificate(p_token text)
returns jsonb language sql stable security definer set search_path=pg_catalog
as $$
 select case when c.status='active' and r.status='issued' and r.document_hash=c.document_hash then
  jsonb_build_object('status','valid','certificate_code',c.certificate_code,'issued_at',c.issued_at,
   'document_fingerprint',left(c.document_hash,16),
   'notice','Verificação de um registo emitido pelo RentFlow. Não comprova propriedade, licenciamento, seguro ou inexistência de ónus.')
 else jsonb_build_object('status','revoked','certificate_code',c.certificate_code,'issued_at',c.issued_at,
   'notice','Este certificado não está activo. Não constitui prova oficial de propriedade ou regularidade da viatura.')
 end
 from public.rental_contract_certificates c
 join public.rental_contracts r on r.id=c.contract_id and r.business_id=c.business_id
 where c.token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex')
 limit 1
$$;
revoke all on function private.verify_rental_contract_certificate(text) from public,anon,authenticated;
create or replace function public.verify_rental_contract_certificate(p_token text)
returns jsonb language sql stable security invoker set search_path=''
as $$ select private.verify_rental_contract_certificate(p_token); $$
revoke all on function public.verify_rental_contract_certificate(text) from public,authenticated;
grant execute on function public.verify_rental_contract_certificate(text) to anon;
-- The only private function exposed to anon is a read-only verifier returning a minimal public payload.
grant usage on schema private to anon;
revoke all on function private.verify_rental_contract_certificate(text) from public,authenticated;
grant execute on function private.verify_rental_contract_certificate(text) to anon;
