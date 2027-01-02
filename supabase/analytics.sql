-- Separate analytics tables. Run only on the intended Supabase project.
begin;
create table public.site_analytics_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.site_analytics_admins enable row level security;
revoke all on public.site_analytics_admins from public, anon, authenticated;
grant select on public.site_analytics_admins to authenticated;
create policy "Admin reads own membership" on public.site_analytics_admins for select to authenticated using ((select auth.uid()) = user_id);

create table public.site_analytics_events (
  id uuid primary key,
  occurred_at timestamptz not null default now(),
  visitor_id uuid not null,
  kind text not null check (kind in ('pageview','addon_click','download_click')),
  path text not null check (length(path) <= 180 and path ~ '^/[a-zA-Z0-9./_-]*$'),
  addon text check (length(addon) <= 80 and addon ~ '^[a-z0-9-]+$'),
  version text check (version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  file text check (length(file) <= 140 and file ~ '^[a-z0-9.-]+$'),
  device text not null check (device in ('mobile','desktop','tablet','unknown')),
  country text not null check (country ~ '^[A-Z]{2}$' or country = '--'),
  source text not null check (length(source) <= 120 and source ~ '^[a-zA-Z0-9.-]+$'),
  check ((kind = 'pageview' and addon is null and version is null and file is null) or
         (kind = 'addon_click' and addon is not null and version is null and file is null) or
         (kind = 'download_click' and addon is not null and version is not null and file is not null))
);
alter table public.site_analytics_events enable row level security;
revoke all on public.site_analytics_events from public, anon, authenticated;
grant select on public.site_analytics_events to authenticated;
grant insert on public.site_analytics_events to service_role;
create policy "Only analytics administrators read events" on public.site_analytics_events for select to authenticated
using (exists (select 1 from public.site_analytics_admins a where a.user_id = (select auth.uid())));
create index site_analytics_events_date_idx on public.site_analytics_events (occurred_at);

create function public.site_analytics_summary(p_days integer default 7)
returns jsonb language plpgsql stable security invoker set search_path = ''
as $$
declare from_day date;
declare today date := (now() at time zone 'America/Cuiaba')::date;
declare result jsonb;
begin
  if not exists (select 1 from public.site_analytics_admins where user_id = (select auth.uid())) then
    raise exception 'Analytics admin only' using errcode = '42501';
  end if;
  if p_days not in (1,7,30,90,365) then raise exception 'Invalid period'; end if;
  from_day := today - (p_days - 1);
  with events as materialized (
    select *, (occurred_at at time zone 'America/Cuiaba')::date as local_day
    from public.site_analytics_events
    where occurred_at >= (from_day::timestamp at time zone 'America/Cuiaba')
      and occurred_at < ((today+1)::timestamp at time zone 'America/Cuiaba')
  ), days as (
    select generate_series(from_day::timestamp,today::timestamp,interval '1 day')::date as day
  ), daily as (
    select d.day, count(e.id) filter (where e.kind='pageview') as visits,
      count(e.id) filter (where e.kind='addon_click') as clicks,
      count(e.id) filter (where e.kind='download_click') as downloads
      from days d left join events e on d.day=e.local_day group by d.day
  ), addons as (
    select addon, count(*) filter (where kind='addon_click') as clicks,
      count(*) filter (where kind='download_click') as downloads
    from events where addon is not null group by addon
  ), versions as (
    select addon, version, file, count(*) as downloads from events
    where kind='download_click' group by addon,version,file
  ), countries as (
    select country as name,count(*) as total from events where kind='pageview' group by country
  ), devices as (
    select device as name,count(*) as total from events where kind='pageview' group by device
  ), sources as (
    select source as name,count(*) as total from events where kind='pageview' group by source order by total desc limit 20
  )
  select jsonb_build_object(
    'visits',(select count(*) from events where kind='pageview'),
    'visitors',(select count(distinct visitor_id) from events where kind='pageview'),
    'clicks',(select count(*) from events where kind='addon_click'),
    'downloads',(select count(*) from events where kind='download_click'),
    'daily',coalesce((select jsonb_agg(to_jsonb(d) order by d.day) from daily d),'[]'::jsonb),
    'addons',coalesce((select jsonb_agg(to_jsonb(a) order by a.downloads desc,a.clicks desc) from addons a),'[]'::jsonb),
    'versions',coalesce((select jsonb_agg(to_jsonb(v) order by v.downloads desc) from versions v),'[]'::jsonb),
    'countries',coalesce((select jsonb_agg(to_jsonb(c) order by c.total desc) from countries c),'[]'::jsonb),
    'devices',coalesce((select jsonb_agg(to_jsonb(d) order by d.total desc) from devices d),'[]'::jsonb),
    'sources',coalesce((select jsonb_agg(to_jsonb(s) order by s.total desc) from sources s),'[]'::jsonb)
  ) into result;
  return result;
end;
$$;
revoke all on function public.site_analytics_summary(integer) from public, anon, authenticated;
grant execute on function public.site_analytics_summary(integer) to authenticated;
commit;
