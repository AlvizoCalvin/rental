-- DriveFlow Vehicles Schema
-- Run this in Supabase SQL Editor to make the Inventory dashboard dynamic

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  make text not null,
  model text not null,
  year int not null,
  license_plate text not null unique,
  class text not null check (class in ('Luxury Sedan', 'Electric / Hybrid', 'SUVs & Vans', 'Compact', 'Sports')),
  status text not null default 'AVAILABLE' check (status in ('AVAILABLE', 'RENTED', 'MAINTENANCE')),
  daily_rate_cents int not null,
  mileage int not null default 0,
  fuel_level_percent int check (fuel_level_percent between 0 and 100),
  battery_level_percent int check (battery_level_percent between 0 and 100),
  image_url text,
  maintenance_alert text,
  created_at timestamptz not null default now()
);

-- Realtime works best with replica identity full for update events
alter table public.vehicles replica identity full;

-- Realtime (required for postgres_changes subscriptions)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'vehicles'
    ) then
      alter publication supabase_realtime add table public.vehicles;
    end if;
  end if;
end $$;

-- Row Level Security (RLS)
alter table public.vehicles enable row level security;

-- Grants (required for PostgREST / anon key reads)
grant select on table public.vehicles to anon, authenticated;

-- Minimal read-only policies for anon key
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'vehicles' and policyname = 'public_read_vehicles'
  ) then
    execute 'create policy "public_read_vehicles" on public.vehicles for select to anon using (true);';
  end if;
end $$;

-- Seed data to match the UI mockups
insert into public.vehicles (make, model, year, license_plate, class, status, daily_rate_cents, mileage, fuel_level_percent, battery_level_percent, image_url, maintenance_alert)
values
  ('Porsche', '911 Carrera', 2023, 'ZYN-4921', 'Luxury Sedan', 'AVAILABLE', 24000, 12402, 85, null, 'https://images.unsplash.com/photo-1503378414620-3b9b4a44b80e?q=80&w=800&auto=format&fit=crop', null),
  ('BMW', '5 Series', 2022, 'KLP-8802', 'Luxury Sedan', 'RENTED', 11000, 34119, null, 42, 'https://images.unsplash.com/photo-1555215695-3004980ad54e?q=80&w=800&auto=format&fit=crop', null),
  ('Jeep', 'Wrangler', 2021, 'OFF-ROAD-1', 'SUVs & Vans', 'MAINTENANCE', 8500, 45800, 100, null, 'https://images.unsplash.com/photo-1533473359331-019672ff0a38?q=80&w=800&auto=format&fit=crop', 'Engine Check')
on conflict (license_plate) do nothing;
