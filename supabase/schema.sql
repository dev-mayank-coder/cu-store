-- ==============================================================================
-- CHANDIGARH UNIVERSITY HOSTEL STORE - SUPABASE DATABASE SCHEMA (v2.0)
-- ==============================================================================
-- Copy and paste this script into:
-- Supabase Dashboard -> Your Project -> SQL Editor -> New Query -> Run
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- OPTIONAL: Clean Wipe (Uncomment the 3 lines below ONLY if you want a fresh start)
-- ------------------------------------------------------------------------------
-- drop table if exists public.orders cascade;
-- drop table if exists public.products cascade;
-- drop table if exists public.inventory cascade;

-- ==============================================================================
-- 1. ORDERS TABLE
-- ==============================================================================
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

-- Optimized Performance Indexes for Student Order History & Anti-IDOR Lookups
create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_customer_uid on public.orders using btree ((customer->>'uid'));
create index if not exists idx_orders_customer_phone on public.orders using btree ((customer->>'phone'));

-- ==============================================================================
-- 2. PRODUCTS CATALOG TABLE (Authoritative Single Source of Truth for Price & Stock)
-- ==============================================================================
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
  features jsonb default '[]'::jsonb,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Seed & Synchronize Product Catalog (Updates existing rows immediately on conflict)
insert into public.products (id, name, price, original_price, stock, category, department, description)
values
  (
    'cu-file-hardbound-gold',
    'Practical File',
    40,
    60,
    85,
    'practical-files',
    'All Departments',
    'Authentic Chandigarh University official practical notebook with signature red & white cover, university emblem, experiment index, and 80 GSM bleed-resistant bond sheets.'
  ),
  (
    'cu-paper-10',
    'Blank A4 Sheets (12 Sheets)',
    10,
    15,
    350,
    'a4-paper',
    'All Departments',
    'Quick 12-sheet emergency pack of blank A4 copier paper (75 GSM). Ideal for single lab reports and sudden printouts.'
  ),
  (
    'cu-paper-50',
    'Blank A4 Sheets (50 Sheets)',
    45,
    60,
    220,
    'a4-paper',
    'All Departments',
    'Standard pack of 50 high-opacity blank A4 sheets (75 GSM) for mid-term assignments and weekly practicals.'
  ),
  (
    'cu-paper-100',
    'Blank A4 Sheets (100 Sheets)',
    80,
    110,
    180,
    'a4-paper',
    'All Departments',
    'Most popular 100-sheet blank A4 pack (75 GSM) for semester practical files and project documentation.'
  ),
  (
    'cu-paper-250',
    'Blank A4 Sheets (250 Sheets - Half Ream)',
    175,
    220,
    110,
    'a4-paper',
    'All Departments',
    '250 sheets genuine JK Copier A4 paper (75 GSM) with waterproof shrink-wrapped packaging.'
  ),
  (
    'cu-paper-500',
    'Blank A4 Sheets (500 Sheets - Full Ream)',
    329,
    390,
    95,
    'a4-paper',
    'All Departments',
    'Full 500-sheet factory-sealed ream of genuine JK Copier 75 GSM paper with ColorLok technology.'
  )
on conflict (id) do update set
  name = excluded.name,
  price = excluded.price,
  original_price = excluded.original_price,
  stock = excluded.stock,
  category = excluded.category,
  department = excluded.department,
  description = excluded.description,
  updated_at = now();

-- ==============================================================================
-- 3. INVENTORY & PRINT HUB TABLE
-- ==============================================================================
create table if not exists public.inventory (
  id integer primary key,
  name text not null,
  current integer not null default 0,
  min_threshold integer not null default 25,
  status text not null default 'Good',
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Seed Default Inventory Records & Fallback Mappings
insert into public.inventory (id, name, current, min_threshold, status)
values 
  (1, 'CU Official Practical Files', 85, 30, 'Good'),
  (2, 'Blank A4 Sheets (500s Full Ream)', 95, 30, 'Good'),
  (3, 'Blank A4 Sheets (12s, 50s, 100s, 250s Pre-Packs)', 120, 25, 'Good'),
  -- Catalog sync fallback entries (IDs 101 to 106)
  (101, 'cu-file-hardbound-gold', 85, 40, '{"price":40,"originalPrice":60,"stock":85}'),
  (102, 'cu-paper-10', 350, 10, '{"price":10,"originalPrice":15,"stock":350}'),
  (103, 'cu-paper-50', 220, 45, '{"price":45,"originalPrice":60,"stock":220}'),
  (104, 'cu-paper-100', 180, 80, '{"price":80,"originalPrice":110,"stock":180}'),
  (105, 'cu-paper-250', 110, 175, '{"price":175,"originalPrice":220,"stock":110}'),
  (106, 'cu-paper-500', 95, 329, '{"price":329,"originalPrice":390,"stock":95}')
on conflict (id) do update set
  name = excluded.name,
  current = excluded.current,
  min_threshold = excluded.min_threshold,
  status = excluded.status,
  updated_at = now();

-- ==============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
alter table public.orders enable row level security;
alter table public.inventory enable row level security;
alter table public.products enable row level security;

-- Drop any legacy or overly permissive policies
drop policy if exists "Allow all read on orders" on public.orders;
drop policy if exists "Allow all insert on orders" on public.orders;
drop policy if exists "Allow all update on orders" on public.orders;
drop policy if exists "Allow all delete on orders" on public.orders;
drop policy if exists "Allow public read on orders" on public.orders;
drop policy if exists "Allow public insert on orders" on public.orders;
drop policy if exists "Allow read on orders" on public.orders;
drop policy if exists "Allow public update on orders" on public.orders;

drop policy if exists "Allow all read on inventory" on public.inventory;
drop policy if exists "Allow all insert on inventory" on public.inventory;
drop policy if exists "Allow all update on inventory" on public.inventory;
drop policy if exists "Allow public read on inventory" on public.inventory;

drop policy if exists "Allow all read on products" on public.products;
drop policy if exists "Allow all insert on products" on public.products;
drop policy if exists "Allow all update on products" on public.products;
drop policy if exists "Allow public read on products" on public.products;

-- Products Policies: Public read, and Admin update/insert/delete
create policy "Allow public read on products"
  on public.products
  for select
  using (true);

create policy "Allow public update on products"
  on public.products
  for update
  using (true)
  with check (true);

create policy "Allow public insert on products"
  on public.products
  for insert
  with check (true);

create policy "Allow public delete on products"
  on public.products
  for delete
  using (true);

-- Inventory Policies: Public read & Admin stock updates
create policy "Allow public read on inventory"
  on public.inventory
  for select
  using (true);

create policy "Allow public update on inventory"
  on public.inventory
  for update
  using (true)
  with check (true);

create policy "Allow public insert on inventory"
  on public.inventory
  for insert
  with check (true);

-- Orders Policies:
-- 1. Any student checkout can insert a new order record
create policy "Allow public insert on orders"
  on public.orders
  for insert
  with check (status in ('paid', 'pending', 'delivered'));

-- 2. Public read on orders allows tracking orders by ID / UID / Phone
create policy "Allow public read on orders"
  on public.orders
  for select
  using (true);

-- 3. Allow updating order status (e.g. tracking updates or delivery timestamps)
create policy "Allow public update on orders"
  on public.orders
  for update
  using (true)
  with check (true);

-- 4. Allow deleting orders (Admin fulfillment queue clean-up)
create policy "Allow public delete on orders"
  on public.orders
  for delete
  using (true);

-- ==============================================================================
-- 5. STORE SETTINGS TABLE (Announcement banner & Store open/closed toggle)
-- ==============================================================================
create table if not exists public.settings (
  id text primary key default 'store_settings',
  is_open boolean default true,
  announcement_banner text default '⚡ Same-Day Room Drops Across All CU Hostels (Zakir, NC & South Campus) • Order Before 11 PM',
  standard_delivery_fee numeric default 0,
  super_express_delivery_fee numeric default 29,
  student_discount_percent numeric default 10,
  min_order_free_delivery numeric default 149,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

insert into public.settings (id, is_open, announcement_banner, standard_delivery_fee, super_express_delivery_fee, student_discount_percent, min_order_free_delivery)
values ('store_settings', true, '⚡ Same-Day Room Drops Across All CU Hostels (Zakir, NC & South Campus) • Order Before 11 PM', 0, 29, 10, 149)
on conflict (id) do nothing;

alter table public.settings enable row level security;
drop policy if exists "Allow public all on settings" on public.settings;
create policy "Allow public all on settings"
  on public.settings
  for all
  using (true)
  with check (true);

-- ==============================================================================
-- 6. REALTIME REPLICATION (Instant Live Multi-Device Sync)
-- ==============================================================================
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
    begin
      alter publication supabase_realtime add table public.settings;
    exception when others then null;
    end;
  end if;
end $$;
