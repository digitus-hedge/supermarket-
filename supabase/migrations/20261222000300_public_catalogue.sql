-- What anonymous shoppers may see.
--
-- These views run with their owner's rights ON PURPOSE (security_invoker off):
-- visitors have no access to the base tables, and the WHERE clauses here are
-- the whole public visibility rule. Supabase's linter flags such views as
-- "security definer view"; that is expected. Private columns (subscription,
-- account status, draft state) are simply not selected.

create view public.public_stores with (security_barrier = true) as
select
  s.id, s.name, s.slug, s.description, s.store_type, s.logo_path,
  s.contact_email, s.contact_phone, s.address,
  a.id as area_id, a.name as area,
  r.id as region_id, r.name as region,
  d.id as district_id, d.name as district,
  st.id as state_id, st.name as state,
  (select count(*) from public.offers o
    where o.store_id = s.id and o.publication_status = 'published'
      and o.starts_at <= now() and o.expires_at > now()) as live_offers
from public.stores s
join public.areas a on a.id = s.area_id
join public.regions r on r.id = a.region_id
join public.districts d on d.id = r.district_id
join public.states st on st.id = d.state_id
where s.status = 'active';

create view public.public_offers with (security_barrier = true) as
select
  o.id, o.product_name, o.description, o.image_path, o.product_category,
  o.original_price, o.offer_price, o.discount_percent, o.offer_type, o.badge,
  o.starts_at, o.expires_at, o.created_at,
  s.id as store_id, s.name as store_name, s.slug as store_slug,
  s.logo_path as store_logo_path, s.store_type,
  a.id as area_id, a.name as area,
  r.id as region_id, d.id as district_id, d.name as district,
  st.id as state_id
from public.offers o
join public.stores s on s.id = o.store_id
join public.areas a on a.id = s.area_id
join public.regions r on r.id = a.region_id
join public.districts d on d.id = r.district_id
join public.states st on st.id = d.state_id
where s.status = 'active'
  and o.publication_status = 'published'
  and o.starts_at <= now()
  and o.expires_at > now();

revoke all on public.public_stores, public.public_offers from public, anon, authenticated;
grant select on public.public_stores, public.public_offers to anon, authenticated, service_role;

-- Nearest served area to a pair of coordinates (haversine, km). Coordinates
-- are used for this lookup only and never stored.
create function public.nearest_area(p_lat double precision, p_lng double precision,
                                    p_max_km double precision default 60)
returns table (id uuid, name text, distance_km double precision)
language sql stable set search_path = '' as $$
  select * from (
    select a.id, a.name,
      2 * 6371 * asin(least(1, sqrt(
        power(sin(radians(a.latitude - p_lat) / 2), 2)
        + cos(radians(p_lat)) * cos(radians(a.latitude))
          * power(sin(radians(a.longitude - p_lng) / 2), 2)))) as distance_km
    from public.areas a
  ) x
  where x.distance_km <= least(p_max_km, 200)
  order by x.distance_km
  limit 1;
$$;
revoke execute on function public.nearest_area(double precision, double precision, double precision) from public;
grant execute on function public.nearest_area(double precision, double precision, double precision)
  to anon, authenticated;
