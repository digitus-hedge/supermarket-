-- KadaPulse core schema: enums, tables, constraints, indexes.

create extension if not exists pg_trgm with schema extensions;

create type public.user_role as enum ('admin', 'tenant');
create type public.store_type as enum ('supermarket', 'hypermarket');
create type public.store_status as enum ('active', 'suspended');
create type public.subscription_status as enum ('trial', 'active', 'past_due', 'cancelled');
create type public.offer_type as enum ('DAILY', 'WEEKLY', 'SPECIAL_DAY');
create type public.publication_status as enum ('draft', 'published');
create type public.poster_template as enum ('DAILY_FRESH', 'WEEKLY_BLAST', 'FESTIVAL_SPECIAL');
create type public.poster_format as enum ('png', 'jpeg', 'pdf');

-- ---------------------------------------------------------------------------
-- Location hierarchy: state > district > region > area
-- ---------------------------------------------------------------------------
create table public.states (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 2 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.districts (
  id uuid primary key default gen_random_uuid(),
  state_id uuid not null references public.states (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (state_id, name)
);

create table public.regions (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (district_id, name)
);

create table public.areas (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references public.regions (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  -- Centroid, used to match a shopper's coordinates to the nearest served area.
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (region_id, name)
);

-- ---------------------------------------------------------------------------
-- Stores
-- ---------------------------------------------------------------------------
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 80),
  description text check (char_length(description) <= 1000),
  store_type public.store_type not null default 'supermarket',
  -- Object path in the store-logos bucket. Always inside this store's folder.
  logo_path text check (logo_path like id::text || '/%'),
  contact_email text check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone text check (char_length(contact_phone) between 5 and 30),
  address text check (char_length(address) <= 400),
  area_id uuid not null references public.areas (id) on delete restrict,
  subscription_status public.subscription_status not null default 'trial',
  status public.store_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Profiles: one per auth user. Role and store decide everything they may do.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  role public.user_role not null default 'tenant',
  store_id uuid references public.stores (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admins_have_no_store check (role <> 'admin' or store_id is null)
);

-- ---------------------------------------------------------------------------
-- Offers
-- ---------------------------------------------------------------------------
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete restrict,
  product_name text not null check (char_length(btrim(product_name)) between 2 and 120),
  description text check (char_length(description) <= 1000),
  -- Object path in the product-images bucket. Always inside the store's folder.
  image_path text check (image_path like store_id::text || '/%'),
  product_category text not null default 'other' check (product_category in (
    'fruits-vegetables', 'dairy-eggs', 'bakery', 'staples', 'meat-seafood',
    'snacks-beverages', 'household', 'personal-care', 'other')),
  original_price numeric(10, 2) not null,
  offer_price numeric(10, 2) not null,
  discount_percent numeric(5, 2) not null generated always as (
    case when original_price > 0
      then round((original_price - offer_price) / original_price * 100, 2)
      else 0 end) stored,
  offer_type public.offer_type not null,
  badge text check (char_length(badge) <= 40),
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  publication_status public.publication_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint original_price_positive check (original_price > 0),
  constraint offer_price_positive check (offer_price > 0),
  constraint offer_price_not_above_original check (offer_price <= original_price),
  constraint expiry_after_start check (expires_at > starts_at),
  -- Target for poster_offers' composite key.
  unique (id, store_id)
);

-- ---------------------------------------------------------------------------
-- Posters and the offers printed on them
-- ---------------------------------------------------------------------------
create table public.posters (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete restrict,
  template public.poster_template not null,
  format public.poster_format not null,
  offer_type public.offer_type not null,
  headline text not null check (char_length(btrim(headline)) between 1 and 60),
  message text check (char_length(message) <= 140),
  -- Object path in the private generated-posters bucket.
  file_path text not null unique check (file_path like store_id::text || '/%'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (id, store_id)
);

-- Both foreign keys carry store_id, so a poster can only ever reference
-- offers of its own store, whoever writes the row.
create table public.poster_offers (
  poster_id uuid not null,
  offer_id uuid not null,
  store_id uuid not null,
  primary key (poster_id, offer_id),
  foreign key (poster_id, store_id) references public.posters (id, store_id) on delete cascade,
  foreign key (offer_id, store_id) references public.offers (id, store_id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Platform settings (single row)
-- ---------------------------------------------------------------------------
create table public.app_settings (
  id boolean primary key default true check (id),
  default_area_id uuid references public.areas (id) on delete set null,
  expiring_soon_days integer not null default 3 check (expiring_soon_days between 1 and 30),
  updated_at timestamptz not null default now()
);
insert into public.app_settings default values;

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index districts_state_id_idx on public.districts (state_id);
create index regions_district_id_idx on public.regions (district_id);
create index areas_region_id_idx on public.areas (region_id);
create index stores_area_id_idx on public.stores (area_id);
create index stores_status_idx on public.stores (status);
create index profiles_store_id_idx on public.profiles (store_id);
create index offers_store_id_idx on public.offers (store_id, created_at desc);
create index offers_offer_type_idx on public.offers (offer_type);
create index offers_expires_at_idx on public.offers (expires_at);
create index offers_publication_status_idx on public.offers (publication_status);
create index offers_live_idx on public.offers (expires_at, starts_at)
  where publication_status = 'published';
create index offers_product_name_trgm_idx on public.offers
  using gin (product_name extensions.gin_trgm_ops);
create index posters_store_id_idx on public.posters (store_id, created_at desc);
create index poster_offers_offer_id_idx on public.poster_offers (offer_id);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['states', 'districts', 'regions', 'areas', 'stores',
                           'profiles', 'offers', 'app_settings'] loop
    execute format('create trigger set_updated_at before update on public.%I
      for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
