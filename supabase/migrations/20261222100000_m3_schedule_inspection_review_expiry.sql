-- M3.7: persistently expire inspection reviews after the lessor's 48-hour response window.
-- This migration is versioned only; production application requires separate authorization.
create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

-- pg_cron replaces an existing job with the same name, making this migration
-- safe to re-run in a reconciled environment without creating duplicate jobs.
select cron.schedule(
  'rentflow-expire-inspection-reviews',
  '*/5 * * * *',
  'select private.expire_rental_inspection_reviews();'
);
