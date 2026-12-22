-- Authorization: helpers, grants, row level security, guarded writes.
--
-- Principles
--  * Base tables are never readable by anonymous visitors. Shoppers read two
--    narrow views (next migration).
--  * A tenant's store always comes from their profile, never from the request.
--  * Suspension is checked in the write policies, so it takes effect on the
--    next statement, including for sessions that are already open.

-- ---------------------------------------------------------------------------
-- Helpers. SECURITY DEFINER lets them read profiles without re-entering RLS,
-- which is what makes the policies non-recursive. They live in a schema that
-- the Data API does not expose.
-- ---------------------------------------------------------------------------
create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- The caller's store, whatever its status.
create function private.my_store_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select store_id from public.profiles where id = auth.uid() and role = 'tenant';
$$;

-- The caller's store only while it is active; null when suspended.
create function private.my_active_store_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.id
  from public.profiles p
  join public.stores s on s.id = p.store_id
  where p.id = auth.uid() and p.role = 'tenant' and s.status = 'active';
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Grants. Start from nothing, then allow exactly what each role needs.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.states, public.districts, public.regions, public.areas,
  public.app_settings to anon, authenticated;
grant insert, update, delete on public.states, public.districts, public.regions,
  public.areas to authenticated;
grant update on public.app_settings to authenticated;

grant select, insert, update on public.stores to authenticated;
grant select on public.profiles to authenticated;
-- Role and store_id are not updatable through the API by anyone.
grant update (full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.offers to authenticated;
grant select, delete on public.posters to authenticated;
grant select on public.poster_offers to authenticated;

grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.states enable row level security;
alter table public.districts enable row level security;
alter table public.regions enable row level security;
alter table public.areas enable row level security;
alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.offers enable row level security;
alter table public.posters enable row level security;
alter table public.poster_offers enable row level security;
alter table public.app_settings enable row level security;

-- Locations and settings: public to read, admin to change.
do $$
declare t text;
begin
  foreach t in array array['states', 'districts', 'regions', 'areas'] loop
    execute format('create policy "anyone reads" on public.%I for select
      to anon, authenticated using (true)', t);
    execute format('create policy "admin inserts" on public.%I for insert
      to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy "admin updates" on public.%I for update
      to authenticated using ((select private.is_admin()))
      with check ((select private.is_admin()))', t);
    execute format('create policy "admin deletes" on public.%I for delete
      to authenticated using ((select private.is_admin()))', t);
  end loop;
end $$;

create policy "anyone reads" on public.app_settings for select
  to anon, authenticated using (true);
create policy "admin updates" on public.app_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Profiles
create policy "read own or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "update own name" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Stores. No delete policy: suspension keeps the data.
create policy "read own or admin" on public.stores for select to authenticated
  using (id = (select private.my_store_id()) or (select private.is_admin()));
create policy "admin inserts" on public.stores for insert to authenticated
  with check ((select private.is_admin()));
create policy "admin or active owner updates" on public.stores for update to authenticated
  using (id = (select private.my_active_store_id()) or (select private.is_admin()))
  with check (id = (select private.my_active_store_id()) or (select private.is_admin()));

-- Offers. Admins may read them; only the owning, active store may write.
create policy "read own or admin" on public.offers for select to authenticated
  using (store_id = (select private.my_store_id()) or (select private.is_admin()));
create policy "active owner inserts" on public.offers for insert to authenticated
  with check (store_id = (select private.my_active_store_id()));
create policy "active owner updates" on public.offers for update to authenticated
  using (store_id = (select private.my_active_store_id()))
  with check (store_id = (select private.my_active_store_id()));
create policy "active owner deletes" on public.offers for delete to authenticated
  using (store_id = (select private.my_active_store_id()));

-- Posters. Rows are only created by create_poster() below.
create policy "read own or admin" on public.posters for select to authenticated
  using (store_id = (select private.my_store_id()) or (select private.is_admin()));
create policy "active owner deletes" on public.posters for delete to authenticated
  using (store_id = (select private.my_active_store_id()));
create policy "read own or admin" on public.poster_offers for select to authenticated
  using (store_id = (select private.my_store_id()) or (select private.is_admin()));

-- New offers get the caller's store without the client naming it.
alter table public.offers alter column store_id set default private.my_store_id();

-- ---------------------------------------------------------------------------
-- Tenants may edit their store's public contact details, not its identity,
-- location, subscription or status.
-- ---------------------------------------------------------------------------
create function private.guard_store_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and not private.is_admin() and (
       new.id, new.name, new.slug, new.store_type, new.area_id,
       new.subscription_status, new.status, new.created_at)
     is distinct from (
       old.id, old.name, old.slug, old.store_type, old.area_id,
       old.subscription_status, old.status, old.created_at)
  then
    raise exception 'Only an administrator can change these store details'
      using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.guard_store_update() from public;

create trigger guard_store_update before update on public.stores
  for each row execute function private.guard_store_update();

-- ---------------------------------------------------------------------------
-- Every new auth user gets a powerless profile. Role metadata supplied at
-- sign-up is ignored on purpose.
-- ---------------------------------------------------------------------------
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(new.raw_user_meta_data ->> 'full_name', 120));
  return new;
end $$;
revoke all on function private.handle_new_user() from public;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Admin links a login to a store.
create function public.assign_store_user(p_user_id uuid, p_store_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  update public.profiles set store_id = p_store_id
    where id = p_user_id and role = 'tenant';
  if not found then
    raise exception 'No supermarket user with that id' using errcode = 'P0002';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Posters: one gate for every export. The store is derived from the caller,
-- every offer must belong to it, and the file must already be uploaded.
-- ---------------------------------------------------------------------------
create function public.create_poster(
  p_template public.poster_template,
  p_format public.poster_format,
  p_offer_type public.offer_type,
  p_headline text,
  p_message text,
  p_file_path text,
  p_offer_ids uuid[]
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_store uuid := private.my_active_store_id();
  v_ids uuid[];
  v_poster uuid;
begin
  if v_store is null then
    raise exception 'Your store is not active' using errcode = '42501';
  end if;

  select array_agg(distinct x) into v_ids from unnest(p_offer_ids) x where x is not null;
  if coalesce(cardinality(v_ids), 0) not between 1 and 9 then
    raise exception 'A poster needs between 1 and 9 offers' using errcode = '22023';
  end if;
  if (select count(*) from public.offers
      where id = any (v_ids) and store_id = v_store and offer_type = p_offer_type
        and publication_status = 'published' and expires_at > now())
     <> cardinality(v_ids) then
    raise exception 'Every offer must be a current, published offer of your store in the chosen category'
      using errcode = '42501';
  end if;
  if not exists (select 1 from storage.objects
      where bucket_id = 'generated-posters' and name = p_file_path)
     or p_file_path not like v_store::text || '/%' then
    raise exception 'Poster file not found in your store folder' using errcode = '42501';
  end if;

  insert into public.posters
    (store_id, template, format, offer_type, headline, message, file_path, created_by)
  values (v_store, p_template, p_format, p_offer_type, p_headline,
          nullif(btrim(p_message), ''), p_file_path, auth.uid())
  returning id into v_poster;

  insert into public.poster_offers (poster_id, offer_id, store_id)
  select v_poster, x, v_store from unnest(v_ids) x;

  return v_poster;
end $$;

-- ---------------------------------------------------------------------------
-- Dashboard counts. SECURITY INVOKER: RLS decides which rows are counted.
-- ---------------------------------------------------------------------------
create function public.store_stats() returns table (
  total bigint, active bigint, suspended bigint)
language sql stable set search_path = '' as $$
  select count(*), count(*) filter (where status = 'active'),
         count(*) filter (where status = 'suspended')
  from public.stores;
$$;

-- "active" and "expiring" mean live to shoppers, so suspended stores add none.
create function public.offer_stats() returns table (
  total bigint, active bigint, upcoming bigint, expired bigint, expiring bigint)
language sql stable set search_path = '' as $$
  with o as (
    select o.*, (o.publication_status = 'published' and s.status = 'active'
                 and o.starts_at <= now() and o.expires_at > now()) as live
    from public.offers o join public.stores s on s.id = o.store_id)
  select count(*),
    count(*) filter (where live),
    count(*) filter (where starts_at > now()),
    count(*) filter (where expires_at <= now()),
    count(*) filter (where live and expires_at <= now()
      + make_interval(days => (select expiring_soon_days from public.app_settings)))
  from o;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.assign_store_user(uuid, uuid) to authenticated;
grant execute on function public.create_poster(public.poster_template, public.poster_format,
  public.offer_type, text, text, text, uuid[]) to authenticated;
grant execute on function public.store_stats(), public.offer_stats() to authenticated;
