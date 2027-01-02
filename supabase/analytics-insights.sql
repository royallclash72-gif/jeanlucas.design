begin;
create table if not exists public.site_analytics_presence(
 visitor_id uuid primary key,
 path text not null check(length(path)<=180 and path ~ '^/[a-zA-Z0-9./_-]*$'),
 seen_at timestamptz not null default now()
);
alter table public.site_analytics_presence enable row level security;
revoke all on public.site_analytics_presence from public, anon, authenticated;
grant select on public.site_analytics_presence to authenticated;
grant insert,update,select on public.site_analytics_presence to service_role;
create policy "Only analytics administrators read presence" on public.site_analytics_presence for select to authenticated
using (exists(select 1 from public.site_analytics_admins a where a.user_id=(select auth.uid())));
create index if not exists analytics_presence_seen_idx on public.site_analytics_presence(seen_at);
create or replace function public.site_analytics_insights(p_days integer default 7)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare today date := (now() at time zone 'America/Cuiaba')::date;
declare start_at timestamptz;
declare prior_at timestamptz;
declare end_at timestamptz;
declare base jsonb;
declare extra jsonb;
begin
 base := public.site_analytics_summary(p_days);
 start_at := ((today-p_days+1)::timestamp at time zone 'America/Cuiaba');
 prior_at := ((today-2*p_days+1)::timestamp at time zone 'America/Cuiaba');
 end_at := ((today+1)::timestamp at time zone 'America/Cuiaba');
 with current_events as materialized (
   select * from public.site_analytics_events where occurred_at>=start_at and occurred_at<end_at
 ), previous_events as (
   select * from public.site_analytics_events where occurred_at>=prior_at and occurred_at<start_at
 ), addon_visitors as (
   select addon,visitor_id,min(occurred_at) filter(where kind='addon_click') first_click,max(occurred_at) filter(where kind='download_click') last_download
   from current_events where addon is not null group by addon,visitor_id
 ), conversion as (
   select addon,count(*) filter(where first_click is not null) clicked,
   count(*) filter(where first_click is not null and last_download>=first_click) converted
   from addon_visitors group by addon
 ), hour_counts as (
   select h.hour,count(e.id) visits from generate_series(0,23) h(hour)
   left join current_events e on e.kind='pageview' and extract(hour from e.occurred_at at time zone 'America/Cuiaba')=h.hour
   group by h.hour
 ), recent as (
   select distinct on(visitor_id) visitor_id,path from public.site_analytics_events
   where occurred_at>now()-interval '5 minutes' order by visitor_id,occurred_at desc
 ), online as (
   select visitor_id,path from public.site_analytics_presence where seen_at>now()-interval '5 minutes'
   union all select visitor_id,path from recent r where not exists(select 1 from public.site_analytics_presence p where p.visitor_id=r.visitor_id and p.seen_at>now()-interval '5 minutes')
 ), online_pages as (
   select path,count(*) total from online group by path
 )
 select jsonb_build_object(
 'previous',(select jsonb_build_object('visits',count(*) filter(where kind='pageview'),'visitors',count(distinct visitor_id) filter(where kind='pageview'),'clicks',count(*) filter(where kind='addon_click'),'downloads',count(*) filter(where kind='download_click')) from previous_events),
 'conversion',coalesce((select jsonb_agg(to_jsonb(c) order by c.addon) from conversion c),'[]'::jsonb),
 'hours',(select jsonb_agg(to_jsonb(h) order by h.hour) from hour_counts h),
 'online',(select count(*) from online),
 'online_pages',coalesce((select jsonb_agg(to_jsonb(p) order by total desc,path) from online_pages p),'[]'::jsonb)
 ) into extra;
 return base||extra;
end;
$$;
revoke all on function public.site_analytics_insights(integer) from public,anon,authenticated;
grant execute on function public.site_analytics_insights(integer) to authenticated;
commit;
