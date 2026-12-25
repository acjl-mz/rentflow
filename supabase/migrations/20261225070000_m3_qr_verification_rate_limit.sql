-- M3 public QR verification rate limiting. Apply only after the base QR migration.
create table private.rental_qr_verification_rate_limits (
  bucket_key text primary key check (bucket_key ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  expires_at timestamptz not null
);
create index rental_qr_verification_rate_limits_expiry_idx on private.rental_qr_verification_rate_limits(expires_at);
revoke all on private.rental_qr_verification_rate_limits from public, anon, authenticated, service_role;

create or replace function public.verify_rental_contract_certificate_rate_limited(p_token text, p_ip_hash text)
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_ip_bucket text;
  v_token_bucket text;
  v_ip_count integer;
  v_token_count integer;
begin
  if p_token !~ '^[a-f0-9]{64}$' or p_ip_hash !~ '^[a-f0-9]{64}$' then
    return pg_catalog.jsonb_build_object('status','not_found','notice','Certificado não encontrado.');
  end if;
  v_ip_bucket := pg_catalog.encode(extensions.digest('ip:' || p_ip_hash, 'sha256'), 'hex');
  v_token_bucket := pg_catalog.encode(extensions.digest('token:' || p_token, 'sha256'), 'hex');
  insert into private.rental_qr_verification_rate_limits as current_bucket (bucket_key,window_started_at,request_count,expires_at)
  values (v_ip_bucket,v_now,1,v_now + interval '2 minutes')
  on conflict (bucket_key) do update set
    window_started_at = case when current_bucket.window_started_at <= v_now - interval '1 minute' then v_now else current_bucket.window_started_at end,
    request_count = case when current_bucket.window_started_at <= v_now - interval '1 minute' then 1 else current_bucket.request_count + 1 end,
    expires_at = v_now + interval '2 minutes'
  returning request_count into v_ip_count;
  insert into private.rental_qr_verification_rate_limits as current_bucket (bucket_key,window_started_at,request_count,expires_at)
  values (v_token_bucket,v_now,1,v_now + interval '2 minutes')
  on conflict (bucket_key) do update set
    window_started_at = case when current_bucket.window_started_at <= v_now - interval '1 minute' then v_now else current_bucket.window_started_at end,
    request_count = case when current_bucket.window_started_at <= v_now - interval '1 minute' then 1 else current_bucket.request_count + 1 end,
    expires_at = v_now + interval '2 minutes'
  returning request_count into v_token_count;
  if v_ip_count > 60 or v_token_count > 10 then
    return pg_catalog.jsonb_build_object('status','rate_limited');
  end if;
  if pg_catalog.mod(pg_catalog.floor(pg_catalog.extract(epoch from v_now))::bigint,60) = 0 then
    delete from private.rental_qr_verification_rate_limits
    where bucket_key in (select bucket_key from private.rental_qr_verification_rate_limits where expires_at <= v_now order by expires_at limit 250);
  end if;
  return private.verify_rental_contract_certificate(p_token);
end;
$$;
revoke all on function public.verify_rental_contract_certificate_rate_limited(text,text) from public, authenticated;
grant execute on function public.verify_rental_contract_certificate_rate_limited(text,text) to service_role;
revoke all on function public.verify_rental_contract_certificate(text) from public, anon, authenticated;
