-- 004_admin_modules.sql: 12-module Admin Studio schema, RLS, Realtime, and seeds

-- Extend products & orders for inventory, fulfilment timestamps, and costing
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists brand text default 'fitte';
alter table public.products add column if not exists sub_category text default '';
alter table public.products add column if not exists unit_cost integer default 0;
alter table public.products add column if not exists reorder_point integer default 10;
alter table public.products add column if not exists materials text default '';
alter table public.products add column if not exists care_notes text default '';

alter table public.orders add column if not exists fulfilment_stage text default 'Placed' check (fulfilment_stage in ('Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'));
alter table public.orders add column if not exists tracking_number text default '';
alter table public.orders add column if not exists packed_at timestamptz;
alter table public.orders add column if not exists shipped_at timestamptz;
alter table public.orders add column if not exists out_for_delivery_at timestamptz;
alter table public.orders add column if not exists delivered_at timestamptz;

create table if not exists public.inventory_movements (
  id text primary key,
  product_id text not null,
  sku text not null,
  product_name text not null,
  type text not null check (type in ('Stock-In', 'Adjustment', 'Damage', 'Return', 'Sale')),
  delta integer not null,
  previous_stock integer not null,
  new_stock integer not null,
  reason text not null default '',
  ref text not null default '',
  created_by text not null default 'manager',
  created_at timestamptz not null default now()
);

create table if not exists public.return_damages (
  id text primary key,
  order_number text not null,
  sku text not null,
  product_id text not null,
  product_name text not null,
  type text not null check (type in ('return', 'damage')),
  qty integer not null check (qty > 0),
  reason text not null,
  disposition text not null check (disposition in ('Restock', 'Write-off', 'Repair', 'Pending')),
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Completed', 'Rejected')),
  refund_amount integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id text primary key,
  code text unique not null,
  type text not null check (type in ('percent', 'fixed', 'free_shipping')),
  value integer not null default 0,
  min_spend integer not null default 0,
  usage_limit integer not null default 100,
  per_customer_limit integer not null default 1,
  used_count integer not null default 0,
  start_date text not null,
  expiry_date text not null,
  status text not null default 'Active' check (status in ('Active', 'Disabled', 'Expired')),
  created_at timestamptz not null default now()
);

create table if not exists public.customer_rewards (
  email text primary key,
  name text not null default '',
  tier text not null default 'Blush' check (tier in ('Blush', 'Rose', 'Plum')),
  points integer not null default 0 check (points >= 0 and points <= 2000),
  updated_at timestamptz not null default now()
);

create table if not exists public.rewards_ledger (
  id text primary key,
  customer_email text not null,
  delta integer not null,
  balance_after integer not null,
  reason text not null,
  created_by text not null default 'manager',
  created_at timestamptz not null default now()
);

create table if not exists public.shipping_zones (
  id text primary key,
  region text unique not null,
  cities text not null default '',
  standard_fee integer not null default 150,
  express_fee integer not null default 280,
  eta_days text not null default '2-5 days',
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id text primary key,
  customer_name text not null,
  customer_email text not null,
  subject text not null,
  status text not null default 'Open' check (status in ('Open', 'In progress', 'Resolved')),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  messages jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.login_attempts (
  id text primary key,
  email text not null,
  success boolean not null,
  reason text default '',
  user_agent text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.security_logs (
  id text primary key,
  event text not null,
  actor_email text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  detail text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id text primary key,
  store_name text not null default 'fitte',
  support_email text not null default 'studio@fitte.ph',
  points_cap integer not null default 2000,
  free_shipping_threshold integer not null default 2500,
  default_shipping_fee integer not null default 150,
  lockout_max_attempts integer not null default 5,
  lockout_minutes integer not null default 15,
  updated_at timestamptz not null default now()
);

-- Enable RLS
alter table public.inventory_movements enable row level security;
alter table public.return_damages enable row level security;
alter table public.coupons enable row level security;
alter table public.customer_rewards enable row level security;
alter table public.rewards_ledger enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.support_tickets enable row level security;
alter table public.login_attempts enable row level security;
alter table public.security_logs enable row level security;
alter table public.store_settings enable row level security;

-- Policies
create policy "inv_mov_manager_all" on public.inventory_movements for all using (public.is_manager()) with check (public.is_manager());
create policy "ret_dmg_manager_all" on public.return_damages for all using (public.is_manager()) with check (public.is_manager());

create policy "coupons_public_read" on public.coupons for select using (true);
create policy "coupons_manager_write" on public.coupons for all using (public.is_manager()) with check (public.is_manager());

create policy "rewards_read_own_or_manager" on public.customer_rewards for select using (public.is_manager() or lower(email) = lower(auth.jwt() ->> 'email'));
create policy "rewards_manager_write" on public.customer_rewards for all using (public.is_manager()) with check (public.is_manager());
create policy "ledger_manager_all" on public.rewards_ledger for all using (public.is_manager()) with check (public.is_manager());

create policy "shipping_public_read" on public.shipping_zones for select using (true);
create policy "shipping_manager_write" on public.shipping_zones for all using (public.is_manager()) with check (public.is_manager());

create policy "tickets_insert_public" on public.support_tickets for insert with check (true);
create policy "tickets_manager_all" on public.support_tickets for all using (public.is_manager()) with check (public.is_manager());

create policy "login_attempts_public_insert" on public.login_attempts for insert with check (true);
create policy "login_attempts_public_read_lockout" on public.login_attempts for select using (true);
create policy "login_attempts_manager_delete" on public.login_attempts for delete using (public.is_manager());

create policy "security_logs_public_insert_alert" on public.security_logs for insert with check (true);
create policy "security_logs_manager_read" on public.security_logs for select using (public.is_manager());

create policy "store_settings_public_read" on public.store_settings for select using (true);
create policy "store_settings_manager_write" on public.store_settings for all using (public.is_manager()) with check (public.is_manager());

-- Realtime publication
do $$
begin
  alter publication supabase_realtime add table
    public.inventory_movements,
    public.return_damages,
    public.coupons,
    public.customer_rewards,
    public.rewards_ledger,
    public.shipping_zones,
    public.support_tickets,
    public.login_attempts,
    public.security_logs,
    public.store_settings;
exception when duplicate_object then null;
end $$;

-- Seeds
insert into public.store_settings (id, store_name, support_email, points_cap, free_shipping_threshold, default_shipping_fee, lockout_max_attempts, lockout_minutes)
values ('default', 'fitte', 'studio@fitte.ph', 2000, 2500, 150, 5, 15)
on conflict (id) do nothing;

insert into public.shipping_zones (id, region, cities, standard_fee, express_fee, eta_days, is_active) values
('sz-ncr', 'Metro Manila', 'Makati, BGC, Manila, Quezon City, Pasig, Mandaluyong', 120, 220, '1-2 days', true),
('sz-luzon', 'Luzon (CALABARZON & Central)', 'Cavite, Laguna, Rizal, Batangas, Bulacan, Pampanga', 150, 280, '2-4 days', true),
('sz-visayas', 'Visayas', 'Cebu City, Iloilo City, Bacolod, Mandaue', 190, 340, '3-5 days', true),
('sz-mindanao', 'Mindanao', 'Davao City, Cagayan de Oro, Zamboanga', 220, 390, '4-6 days', true),
('sz-island', 'Island & Palawan', 'Puerto Princesa, Siargao, Boracay, Baguio', 250, 420, '5-7 days', true)
on conflict (id) do nothing;

insert into public.coupons (id, code, type, value, min_spend, usage_limit, per_customer_limit, used_count, start_date, expiry_date, status) values
('cpn-1', 'CITYEDIT10', 'percent', 10, 3000, 250, 1, 42, '2026-01-01', '2026-12-31', 'Active'),
('cpn-2', 'ATELIER500', 'fixed', 500, 5000, 100, 1, 19, '2026-03-01', '2026-12-31', 'Active'),
('cpn-3', 'FREESHIP26', 'free_shipping', 150, 1500, 500, 2, 118, '2026-01-01', '2026-12-31', 'Active')
on conflict (id) do nothing;

insert into public.support_tickets (id, customer_name, customer_email, subject, status, priority, messages) values
('tkt-101', 'Camille Soriano', 'camille.soriano@example.com', 'Exchange Amara Slip Dress size S to M', 'Open', 'High', '[{"sender":"customer","name":"Camille Soriano","body":"Hi studio, can I exchange my Amara Linen Slip Dress from S to M? Tags are still attached.","at":"2026-12-11T09:15:00Z"}]'::jsonb),
('tkt-102', 'Bianca Elizalde', 'bianca.e@example.com', 'Same-day courier request for Makati order', 'In progress', 'Medium', '[{"sender":"customer","name":"Bianca Elizalde","body":"Order FT-88219 placed this morning — hoping to receive before Friday flight.","at":"2026-12-11T14:20:00Z"},{"sender":"studio","name":"fitte Studio","body":"Checking with our Makati dispatch rider now and will share tracking shortly.","at":"2026-12-11T15:05:00Z"}]'::jsonb),
('tkt-103', 'Tessa Marfori', 'tessa.m@example.com', 'Care instructions for Noemi Suede Mules', 'Resolved', 'Low', '[{"sender":"customer","name":"Tessa Marfori","body":"Do you recommend suede protector spray before first wear?","at":"2026-12-09T11:00:00Z"},{"sender":"studio","name":"fitte Studio","body":"Yes, a light mist of breathable suede guard keeps the taupe nap pristine.","at":"2026-12-09T11:45:00Z"}]'::jsonb)
on conflict (id) do nothing;
