-- Retire the old Supabase TMDB cache.
--
-- tmdb_cache and its nightly purge job belonged to the Supabase "tmdb" Edge
-- Function, which the Cloudflare proxy (functions/api/tmdb) replaced. The
-- table only holds cached TMDB responses, so nothing is lost: the Cloudflare
-- edge cache does this job now.
--
-- Not yet applied to the live project: it deletes a table, so it runs when
-- you choose (supabase db push, or the deploy workflow on master).

SELECT cron.unschedule('purge-tmdb-cache')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'purge-tmdb-cache');

DROP TABLE IF EXISTS public.tmdb_cache;
