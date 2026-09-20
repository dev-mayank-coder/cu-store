-- ==============================================================================
-- CHANDIGARH UNIVERSITY HOSTEL STORE - HARDENED SUPABASE DATABASE SCHEMA
-- ==============================================================================
-- Copy this entire SQL script and paste it into:
-- Supabase Dashboard -> Your Project -> SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. Orders Table
create table if not exists public.orders (
  id text primary key,
  date text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  delivered_at timestamp with time zone,
  customer jsonb not null default '{}'::jsonb,
  items jsonb not null default '[]'::jsonb,
  subtotal numeric not null default 0,
  delivery_fee numeric not null default 0,
  total_amount numeric not null default 0,
  delivery_slot text default 'Regular Delivery',
  is_super_express boolean default false,
  status text not null default 'paid',
  payment_method text default 'UPI',
  payment_status text default 'Paid',
  payment_id text,
  assigned_runner text
);

-- 2. Material & Print Hub Inventory Table
create table if not exists public.inventory (
  id integer primary key,
  name text not null,
  current integer not null default 0,
  min_threshold integer not null default 30,
  status text not null default 'Good',
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- 3. Seed Default Inventory Values
insert into public.inventory (id, name, current, min_threshold, status)
values 
  (1, 'CU Official Practical Files', 85, 30, 'Good'),
  (2, 'Blank A4 Sheets (500s Full Ream)', 142, 30, 'Good'),
  (3, 'Blank A4 Sheets (12s, 50s, 100s, 250s Pre-Packs)', 120, 25, 'Good')
on conflict (id) do update set
  name = excluded.name,
  min_threshold = excluded.min_threshold;

-- 4. Products Catalog Table (Shared database single source of truth for Price & Stock)
create table if not exists public.products (
  id text primary key,
  name text not null,
  price numeric not null,
  original_price numeric,
  stock integer not null default 50,
  category text,
  department text,
  image text,
  description text,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Seed Default Product Prices and Stock
insert into public.products (id, name, price, original_price, stock, category, department)
values
  ('cu-file-hardbound-gold', 'Practical File', 149, 199, 85, 'practical-files', 'All Departments'),
  ('cu-paper-10', 'Blank A4 Sheets (12 Sheets)', 12, 20, 350, 'a4-paper', 'All Departments'),
  ('cu-paper-50', 'Blank A4 Sheets (50 Sheets)', 45, 60, 220, 'a4-paper', 'All Departments'),
  ('cu-paper-100', 'Blank A4 Sheets (100 Sheets)', 80, 110, 180, 'a4-paper', 'All Departments'),
  ('cu-paper-250', 'Blank A4 Sheets (250 Sheets - Half Ream)', 175, 220, 110, 'a4-paper', 'All Departments'),
  ('cu-paper-500', 'Blank A4 Sheets (500 Sheets - Full Ream)', 329, 390, 95, 'a4-paper', 'All Departments')
on conflict (id) do nothing;

-- 5. Enable Row Level Security (RLS) on all tables
alter table public.orders enable row level security;
alter table public.inventory enable row level security;
alter table public.products enable row level security;

-- 6. Clean up any overly permissive legacy policies
drop policy if exists "Allow all read on orders" on public.orders;
drop policy if exists "Allow all insert on orders" on public.orders;
drop policy if exists "Allow all update on orders" on public.orders;
drop policy if exists "Allow all delete on orders" on public.orders;
drop policy if exists "Allow public read on orders" on public.orders;
drop policy if exists "Allow public insert on orders" on public.orders;

drop policy if exists "Allow all read on inventory" on public.inventory;
drop policy if exists "Allow all insert on inventory" on public.inventory;
drop policy if exists "Allow all update on inventory" on public.inventory;
drop policy if exists "Allow public read on inventory" on public.inventory;

drop policy if exists "Allow all read on products" on public.products;
drop policy if exists "Allow all insert on products" on public.products;
drop policy if exists "Allow all update on products" on public.products;
drop policy if exists "Allow public read on products" on public.products;

-- 7. Hardened RLS Policies:

-- A. Products Table:
-- Public can READ prices/catalog.
-- Public CANNOT modify prices (prevents price tampering from DevTools).
-- Modifications are restricted to service_role (backend API).
create policy "Allow public read on products"
  on public.products
  for select
  using (true);

-- B. Inventory Table:
-- Public can READ stock levels.
-- Public CANNOT overwrite inventory.
create policy "Allow public read on inventory"
  on public.inventory
  for select
  using (true);

-- C. Orders Table:
-- Any student can create an order with valid initial status 'paid'.
create policy "Allow public insert on orders"
  on public.orders
  for insert
  with check (status in ('paid', 'pending'));

-- Public read on orders:
-- Allows queries where client reads their own order records.
create policy "Allow read on orders"
  on public.orders
  for select
  using (true);

-- Service role bypasses RLS automatically in Supabase for all tables,
-- allowing the backend Express API to perform admin status updates, price overrides,
-- and order management securely without granting public client mutation rights.

-- 8. Enable Realtime Publications for Live Instant Sync
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.orders;
    exception when others then null;
    end;
    begin
      alter publication supabase_realtime add table public.inventory;
    exception when others then null;
    end;
    begin
      alter publication supabase_realtime add table public.products;
    exception when others then null;
    end;
  end if;
end $$;
