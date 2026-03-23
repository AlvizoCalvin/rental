-- DriveFlow minimal schema for Customers + Reservations
-- Run this in Supabase SQL Editor.

-- Enable UUID generation (Supabase usually has these available)
create extension if not exists "pgcrypto";

-- Customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text not null unique,
  name text not null,
  city text,
  email text,
  phone text,
  rentals int not null default 0,
  tier text not null default 'Standard' check (tier in ('Elite Platinum', 'Preferred', 'Standard')),
  member_since text,
  last_rental text,
  revenue_contributed text,
  preferred_vehicle_class text[] not null default array[]::text[],
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Reservations / Bookings
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  reservation_code text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_code text,
  vehicle text not null,
  start_date date,
  end_date date,
  pickup_at timestamptz,
  return_at timestamptz,
  status text not null default 'Confirmed' check (status in ('In Progress', 'Confirmed', 'Action Required')),
  amount_cents int not null default 0,
  image_url text,
  created_at timestamptz not null default now()
);

-- If the table already existed, ensure new columns exist
alter table public.reservations add column if not exists pickup_at timestamptz;
alter table public.reservations add column if not exists return_at timestamptz;
alter table public.reservations add column if not exists amount_cents int not null default 0;

create index if not exists reservations_customer_id_idx on public.reservations(customer_id);
create index if not exists reservations_status_idx on public.reservations(status);

-- Realtime works best with replica identity full for update events
alter table public.customers replica identity full;
alter table public.reservations replica identity full;

-- Realtime (required for postgres_changes subscriptions)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'customers'
    ) then
      alter publication supabase_realtime add table public.customers;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reservations'
    ) then
      alter publication supabase_realtime add table public.reservations;
    end if;
  end if;
end $$;

-- Row Level Security (RLS)
alter table public.customers enable row level security;
alter table public.reservations enable row level security;

-- Grants (required for PostgREST / anon key reads)
grant usage on schema public to anon, authenticated;
grant select on table public.customers to anon, authenticated;
grant select on table public.reservations to anon, authenticated;

-- Minimal read-only policies for anon key (for demo/admin-less console)
-- If you add auth later, tighten these.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'customers' and policyname = 'public_read_customers'
  ) then
    execute 'create policy "public_read_customers" on public.customers for select to anon using (true);';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'reservations' and policyname = 'public_read_reservations'
  ) then
    execute 'create policy "public_read_reservations" on public.reservations for select to anon using (true);';
  end if;
end $$;

-- Seed data (optional, safe to delete)
insert into public.customers (customer_code, name, city, email, phone, rentals, tier, member_since, last_rental, revenue_contributed, preferred_vehicle_class, avatar_url)
values
  ('DF-90210', 'Marcus Chen', 'San Francisco, CA', 'marcus.c@example.com', '+1 (555) 012-3456', 24, 'Elite Platinum', 'Oct 2021', '2 days ago', '$14,280.00', array['Luxury SUV','Electric'], 'https://lh3.googleusercontent.com/aida-public/AB6AXuCtvr9mxuf1UPZuAPl0RTqDTrc8Nn-g40JYD6fF_19nqinniG-OD06AJOh7QhUaALF6VwaDo2zyOvgYK44hlWhVKFP3iHVe8DTonxLAP6Ax1gcmF9vjqQ9vynSwbccJXfLlPAG6injZI-PSztI9Eqp1hgHSmryiUid7kTup141Q1OjwjyC2CypPLkOpYSvlhbgcs4LhChsZXuATL3ooOgE5xlIgy7UX9uNLaKISvVUGe--bZdHY39wpCjCp6HHsO2tfv68l5kjwsJm5')
on conflict (customer_code) do nothing;

insert into public.customers (customer_code, name, city, email, phone, rentals, tier, member_since, last_rental, revenue_contributed, preferred_vehicle_class, avatar_url)
values
  ('DF-88122', 'Elena Rodriguez', 'San Jose, CA', 'elena.rod@webmail.com', '+1 (555) 998-1122', 12, 'Preferred', 'Feb 2022', '6 days ago', '$6,190.00', array['Luxury Sedan'], 'https://lh3.googleusercontent.com/aida-public/AB6AXuCLdGApX5H4St6V5vjvnA7xrOr9A-3-zuFUISehsalgkmQBVQxn6jQC93D8NfaMb_Uq77LbV7roGjwYeUAQRtDsIc73Es49uJDt6dmY9Vp8EgXKiLjlUytDJHVQXK1P2N-TUqaj0J4uJAVnU4x56X755Qf9tmC_Jxki8jKscXdNTCvYSN9gyrZJv9MsDC56eUAwNAQB2sKsn8iYCofpcZYgwInGC0FpIoKJuZ1mRF4DYF26EnJuAV8ZbawXG3hEJVQ7OrBVd9svBy-V')
on conflict (customer_code) do nothing;

insert into public.customers (customer_code, name, city, email, phone, rentals, tier, member_since, last_rental, revenue_contributed, preferred_vehicle_class, avatar_url)
values
  ('DF-77234', 'David Smith', 'Oakland, CA', 'dsmith@cloud.net', '+1 (555) 443-2211', 5, 'Standard', 'Jun 2023', '3 days ago', '$1,080.00', array['SUV'], 'https://lh3.googleusercontent.com/aida-public/AB6AXuBYwbL2D-Fs055TePmEHJc1AJi8fbTaUT8kw22Lw5hSmYMSG4tNTEUJ5yTqglO_hHJVvhM-ktt9c_tGCgR4bmzoWmkOTYVsFDfQHKhfw6fcKLbD1MuUQA-3EeyZVwgtI780-FXgP0byC-LNQA0qUz71woye1iaUx-ITIF1OWglLAkTiH10iW2VIbhDlcNqNDhvh2wqnFqMbbgD9lA_Lj1Y4wXOG7yOrvics5R3RZtGQFHReB9DYeVtXOtSv8C8UlPl9TAokTbIsrXbJ')
on conflict (customer_code) do nothing;

insert into public.customers (customer_code, name, city, email, phone, rentals, tier, member_since, last_rental, revenue_contributed, preferred_vehicle_class, avatar_url)
values
  ('DF-66551', 'Sarah Jenkins', 'San Francisco, CA', 'jenkins.s@enterprise.com', '+1 (555) 887-1234', 31, 'Elite Platinum', 'Nov 2020', 'yesterday', '$18,740.00', array['Luxury SUV'], 'https://lh3.googleusercontent.com/aida-public/AB6AXuD6MYNZBnN2ct2mf35pYQ-ijjAz9yyki6qOpekdelF0epvIve5VdBbd2qdIV4gNUNiyxTgi7uXaJ85V_wWLusOhixwjQXFyNYokyM30Gu-Q6sHLhrqhIhTRxBsKg5uuud23Jy_CHy7tUxassS8vGS11dOfjIfHWLVXKhlN12atFo8NHK7p-g6Sfs6snZLsmc5hF0dUSM_J_ex8Y6aeNqNGbixvd3R2IlWZdwUShs8o1GwxCGyhp3RC-YW3gl8JrWq8YbaSdQaC5dApj')
on conflict (customer_code) do nothing;

insert into public.reservations (reservation_code, customer_name, customer_code, vehicle, start_date, end_date, status, image_url)
values
  ('RSV-0001', 'Alex Thompson', '#RT-9011', 'Porsche 911 Carrera S', '2023-10-14', '2023-10-18', 'In Progress', 'https://lh3.googleusercontent.com/aida-public/AB6AXuB0zfVDZhLBJjuCEMnssE9zNpU920yTpumQIvoCuLrmsNxWQ7o8m7aMV8cGErYdk8oH4nexAQY56bYRXFJSKAbbaTmwbEG-bVdVpHy3hYCOA7hY2pW7OafObNUfrsqLpWr33gmyLw8OQQuHyey9A5SIps_sTSA8kf5SlwaOHV8lVavUtS-Z82nYc0n6VqfdjlpkehP8TMIDN12z4fxb8zOlip2DTSCjPth4_HHwT9EVJ7CeLUJ2mkBH0ye7msvPrfXAU4ZJ9uA5m_3W')
on conflict (reservation_code) do nothing;

insert into public.reservations (reservation_code, customer_name, customer_code, vehicle, start_date, end_date, status, image_url)
values
  ('RSV-0002', 'Elena Rodriguez', '#RT-8842', 'BMW M4 Competition', '2023-10-20', '2023-10-22', 'Confirmed', 'https://lh3.googleusercontent.com/aida-public/AB6AXuCOY4IypVAcINlVIVm_PZBLnilfo_CxfxlbKMfHP8O9kk89mzGkJixKsBFSv4A4G9P5Mfm3pRlMtu4VsMF_68bqBoJZFbd32A7XCzxNdT30MDESqeUwe3Uyro5Qx8yuUKnOETUXQ6LFFf6WoQ6_fWNWIFRJBEAUDb6Lywtjz5n9yVBGudlK46GuTEOmXD7OoD5m73QjkTvtYyjHJKEw44yIfpymVyB6CfUIPEGl5UYNrC0yIwUt_6jgF3aINuNDd3u4d_RRrWD5GOOp')
on conflict (reservation_code) do nothing;

insert into public.reservations (reservation_code, customer_name, customer_code, vehicle, start_date, end_date, status, image_url)
values
  ('RSV-0003', 'Marcus Sterling', '#RT-7731', 'Tesla Model S Plaid', '2023-10-24', '2023-10-30', 'Action Required', 'https://lh3.googleusercontent.com/aida-public/AB6AXuDzdSn5i_aAFzm793qCjWiSUkQXCJbUraOB8EA4zHYRdeoKyCwQw_z4pL8vp-L0d7uwXb27FYS2dxH7sQIw4zMoaPlKoQb39hopv9tF6wv38NqmVezAMR9gmgItfbUyy7NNKiuyHLFEwfDlZv1qAUZzTsBzjcrAPUOf3TfDSVnT3hJcrOebVmqXdQIfdMQZm9scZFTvanpqGB__Zmbp5gBpHEyMrpB2rh2KxgVlk5EGNby7l4xcSv8mFJODHaDzazQk-MmiAz0QpSR-')
on conflict (reservation_code) do nothing;

insert into public.reservations (reservation_code, customer_name, customer_code, vehicle, start_date, end_date, status, image_url)
values
  ('RSV-0004', 'Sarah Jenkins', '#RT-4112', 'Range Rover Sport SVR', '2023-10-28', '2023-11-02', 'Confirmed', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBtVwEnvAluymdsoIeFhcS-tJHbvWUeQ4CbtTFdMxz3GXSkgpPFp136Zpc3piwQap6gC2mrNkrYqrdG4Wat5O4CGTo7qhMYG3s4UgrXGiu3FGJvm-X6flr_WmcOAgeud85BrHGb8sN5dVIzkfpUFwmzhKZ3_xUAswEyrqFQ-j55McYvNwLe5BWUc0xGYqKotMdVRHiMlLgfjvoqPhIFS1PhZiLsfn6ShnVH7vHvwJkF2ZVK64DMUcLVY_GnTEC7DqNHyb2CmKpfPgxz')
on conflict (reservation_code) do nothing;

-- Optional: set demo times + amounts for the seed rows (safe to re-run)
update public.reservations
set
  pickup_at = coalesce(pickup_at, now() + interval '1 hour'),
  return_at = coalesce(return_at, now() + interval '6 hour'),
  amount_cents = case when amount_cents = 0 then 42000 else amount_cents end
where reservation_code = 'RSV-0001';

update public.reservations
set
  pickup_at = coalesce(pickup_at, now() + interval '3 hour'),
  return_at = coalesce(return_at, now() + interval '1 day'),
  amount_cents = case when amount_cents = 0 then 28000 else amount_cents end
where reservation_code = 'RSV-0002';

update public.reservations
set
  pickup_at = coalesce(pickup_at, now() + interval '5 hour'),
  return_at = coalesce(return_at, now() + interval '2 day'),
  amount_cents = case when amount_cents = 0 then 61000 else amount_cents end
where reservation_code = 'RSV-0003';

update public.reservations
set
  pickup_at = coalesce(pickup_at, now() + interval '8 hour'),
  return_at = coalesce(return_at, now() + interval '3 day'),
  amount_cents = case when amount_cents = 0 then 54000 else amount_cents end
where reservation_code = 'RSV-0004';
