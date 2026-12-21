-- Keep both mobile and web clients on their existing RPC signatures.
create or replace function public.get_home_feed(
  p_limit integer default 20, p_offset integer default 0, p_device_id text default null
) returns table(
  id uuid, title text, description_snippet text, thumbnail_url text,
  coursesity_detail_url text, udemy_url text, is_active boolean, last_seen_at timestamptz,
  rating text, rating_value numeric, review_count integer, duration text,
  duration_text text, source text, badge text, is_saved boolean
) language sql stable security invoker set search_path = '' as $$
  select d.id, d.title, d.description_snippet, d.thumbnail_url, d.coursesity_detail_url,
    d.udemy_url, d.is_active, d.last_seen_at, coalesce(d.rating, d.rating_value::text),
    coalesce(d.rating_value, case when d.rating ~ '^[0-5]([.][0-9]+)?$' then d.rating::numeric end),
    d.review_count, coalesce(d.duration, d.duration_text), coalesce(d.duration_text, d.duration),
    d.source, case when d.first_seen_at > now() - interval '24 hours' then 'New' end,
    p_device_id is not null and exists(
      select 1 from public.deal_saves s where s.deal_id = d.id and s.device_id = p_device_id
    )
  from public.deals d
  where d.is_active and d.last_seen_at > now() - interval '3 days'
  order by d.first_seen_at desc nulls last, d.last_seen_at desc, d.id
  limit least(greatest(coalesce(p_limit, 20), 0), 100) offset greatest(p_offset, 0)
$$;

create or replace function public.search_deals(query text)
returns setof public.deals language sql stable security invoker set search_path = '' as $$
  select d.* from public.deals d
  where d.is_active and d.last_seen_at > now() - interval '3 days'
    and btrim(query) <> '' and strpos(lower(d.title), lower(btrim(query))) > 0
  order by d.first_seen_at desc nulls last, d.last_seen_at desc, d.id
  limit 100
$$;

create index if not exists deals_active_order_idx on public.deals
  (first_seen_at desc nulls last, last_seen_at desc, id) where is_active;
alter view public.deal_stats_24h set (security_invoker = true);
alter function public.cleanup_old_deals() set search_path = '';

-- Keep the scheduler's existing gateway credential in Vault. A second, private
-- token is required so a public client key cannot start a paid import.
do $setup$
declare
  gateway text;
begin
  if not exists (select 1 from vault.secrets where name = 'skillloot_import_token') then
    perform vault.create_secret(gen_random_uuid()::text, 'skillloot_import_token');
  end if;
  if not exists (select 1 from vault.secrets where name = 'skillloot_import_gateway') then
    select substring(command from 'Bearer ([A-Za-z0-9_.-]+)') into gateway
      from cron.job where jobname = 'scrape-every-6-hours';
    if gateway is null then
      raise exception 'Store the project gateway key in Vault as skillloot_import_gateway before scheduling';
    end if;
    perform vault.create_secret(gateway, 'skillloot_import_gateway');
  end if;
end $setup$;

create or replace function public.skillloot_import_allowed(p_token text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from vault.decrypted_secrets
    where name = 'skillloot_import_token' and decrypted_secret = p_token)
$$;
revoke all on function public.skillloot_import_allowed(text) from public, anon, authenticated;
grant execute on function public.skillloot_import_allowed(text) to service_role;

create schema if not exists skillloot_jobs;
revoke all on schema skillloot_jobs from public, anon, authenticated;
create or replace function skillloot_jobs.refresh_courses(notify_users boolean default false)
returns bigint language sql security invoker set search_path = '' as $$
  select net.http_post(
    url := 'https://edzquzoglijjxlslbyll.supabase.co/functions/v1/scrape-coursesity',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='skillloot_import_gateway'),
      'x-import-token', (select decrypted_secret from vault.decrypted_secrets where name='skillloot_import_token')
    ),
    body := jsonb_build_object('notify', notify_users),
    timeout_milliseconds := 105000
  );
$$;
revoke all on function skillloot_jobs.refresh_courses(boolean) from public, anon, authenticated;
select cron.schedule('scrape-every-6-hours', '0 */6 * * *', 'select skillloot_jobs.refresh_courses(true)');
