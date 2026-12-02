-- =====================================================================
-- Herbal skincare store: core schema + Row Level Security
-- Run in Supabase: SQL Editor > New query > paste > Run.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Admin roles ------------------------------------------------
-- Anyone listed here can use the admin panel. 'owner' = the shop owner,
-- 'staff' = limited access (can manage orders/stock, cannot see revenue).
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','staff')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid() and role = 'owner');
$$;

-- ---------- Catalogue --------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order int not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text unique,                       -- P001, P002 ... matches the spreadsheet
  name text not null,
  slug text not null unique,
  category_id uuid references public.categories(id) on delete set null,
  short_description text,
  full_description text,
  skin_types text[] not null default '{}',
  skin_concerns text[] not null default '{}',
  key_ingredients text[] not null default '{}',
  full_ingredients text,
  how_to_use text,
  when_to_use text,                       -- Morning / Night / Morning & Night
  warnings text,
  shelf_life text,
  nafdac_number text,
  keywords text,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_active boolean not null default true, -- hide without deleting
  created_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  sort_order int not null default 0
);

-- Every sellable size of a product. A product with one size has one row.
-- Stock lives here (NOT on products) so 30ml and 50ml are counted separately.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size_label text not null,               -- '30ml', '50g'
  price_kobo bigint not null check (price_kobo > 0),
  sale_price_kobo bigint check (sale_price_kobo is null or sale_price_kobo < price_kobo),
  stock int not null default 0 check (stock >= 0),
  low_stock_threshold int not null default 5,
  sort_order int not null default 0,
  is_active boolean not null default true,
  unique (product_id, size_label)
);
-- Money is stored in KOBO (1 naira = 100 kobo) to avoid rounding errors.

-- ---------- Inventory history -----------------------------------------
-- Every stock change is a row. variant.stock is kept in sync by the function below.
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  change int not null,                    -- +20 restock, -1 sale ...
  reason text not null check (reason in ('sale','restock','correction','damage','cancelled_order','refund')),
  order_id uuid,
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create or replace function public.adjust_stock(
  p_variant uuid, p_change int, p_reason text, p_order uuid default null, p_note text default null
) returns int
language plpgsql security definer set search_path = public as $$
declare new_stock int;
begin
  -- Allowed only for logged-in admins (manual updates) or server code using the
  -- service role (Paystack webhook). Anonymous callers are rejected.
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_admin() then
    raise exception 'not allowed';
  end if;
  update public.product_variants
     set stock = stock + p_change
   where id = p_variant and stock + p_change >= 0
   returning stock into new_stock;
  if new_stock is null then
    raise exception 'insufficient stock or unknown variant';
  end if;
  insert into public.stock_movements (variant_id, change, reason, order_id, note, created_by)
  values (p_variant, p_change, p_reason, p_order, p_note, auth.uid());
  return new_stock;
end $$;

-- Functions are callable by everyone by default in Postgres. Lock this one down.
revoke execute on function public.adjust_stock(uuid, int, text, uuid, text) from public, anon;
grant execute on function public.adjust_stock(uuid, int, text, uuid, text) to authenticated, service_role;

-- ---------- Delivery ---------------------------------------------------
create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,                     -- 'Lagos Mainland'
  fee_kobo bigint not null check (fee_kobo >= 0),
  eta text,                               -- '1-2 days'
  is_active boolean not null default true
);

-- ---------- Carts (needed for abandoned-cart reminders) ---------------
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text,                             -- captured at checkout for guests
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reminder_1_sent_at timestamptz,
  reminder_2_sent_at timestamptz,
  converted_order_id uuid
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity > 0),
  unique (cart_id, variant_id)
);

-- ---------- Orders -----------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('ORD-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  phone text,
  customer_name text not null,
  delivery_address text not null,
  city text,
  state text,
  delivery_zone_id uuid references public.delivery_zones(id),
  subtotal_kobo bigint not null,
  delivery_fee_kobo bigint not null default 0,
  discount_kobo bigint not null default 0,
  total_kobo bigint not null,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded')),
  paystack_reference text unique,
  paid_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,             -- snapshot at purchase time
  size_label text not null,
  unit_price_kobo bigint not null,
  quantity int not null check (quantity > 0)
);

-- ---------- Marketing --------------------------------------------------
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  subscribed_at timestamptz not null default now(),
  synced_to_brevo boolean not null default false
);

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  percent_off int check (percent_off between 1 and 100),
  amount_off_kobo bigint,
  expires_at timestamptz,
  usage_limit int,
  times_used int not null default 0,
  is_active boolean not null default true
);

create table public.store_settings (
  key text primary key,
  value jsonb not null
);

-- =====================================================================
-- Row Level Security: nothing is readable or writable unless allowed here
-- =====================================================================
alter table public.admins                 enable row level security;
alter table public.categories             enable row level security;
alter table public.products               enable row level security;
alter table public.product_images         enable row level security;
alter table public.product_variants       enable row level security;
alter table public.stock_movements        enable row level security;
alter table public.delivery_zones         enable row level security;
alter table public.carts                  enable row level security;
alter table public.cart_items             enable row level security;
alter table public.orders                 enable row level security;
alter table public.order_items            enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.discount_codes         enable row level security;
alter table public.store_settings         enable row level security;

-- Admins table: you can see your own role only. Rows are added via the SQL editor.
create policy "admin reads own role" on public.admins for select using (user_id = auth.uid());

-- Public catalogue: anyone can read active items; only admins can change them.
create policy "public reads categories" on public.categories for select using (true);
create policy "admin writes categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "public reads active products" on public.products for select using (is_active or public.is_admin());
create policy "admin writes products" on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy "public reads images" on public.product_images for select using (true);
create policy "admin writes images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());

create policy "public reads active variants" on public.product_variants for select using (is_active or public.is_admin());
create policy "admin writes variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

create policy "admin reads stock history" on public.stock_movements for select using (public.is_admin());

create policy "public reads zones" on public.delivery_zones for select using (is_active or public.is_admin());
create policy "admin writes zones" on public.delivery_zones for all using (public.is_admin()) with check (public.is_admin());

-- Carts: owners only. Guest carts are handled by server code with the service role.
create policy "own cart" on public.carts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own cart items" on public.cart_items for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));
create policy "admin reads carts" on public.carts for select using (public.is_admin());

-- Orders: customers see only their own; admins see all and update status.
-- Orders are CREATED and marked paid by server code (service role), never by the browser.
create policy "own orders" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "admin updates orders" on public.orders for update using (public.is_admin()) with check (public.is_admin());
create policy "own order items" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

-- Newsletter: anyone can subscribe; only admins can read the list.
create policy "anyone subscribes" on public.newsletter_subscribers for insert with check (true);
create policy "admin reads subscribers" on public.newsletter_subscribers for select using (public.is_admin());

-- Discount codes and settings: admin only (the server validates codes at checkout).
create policy "admin codes" on public.discount_codes for all using (public.is_admin()) with check (public.is_admin());
create policy "public reads settings" on public.store_settings for select using (true);
create policy "owner writes settings" on public.store_settings for all using (public.is_owner()) with check (public.is_owner());

-- ---------- Storage for product photos ---------------------------------
-- Create a PUBLIC bucket called "product-images" in Supabase > Storage,
-- then run these two policies so only admins can upload.
-- insert into storage.buckets (id, name, public) values ('product-images','product-images', true) on conflict do nothing;
-- create policy "admin uploads images" on storage.objects for insert
--   with check (bucket_id = 'product-images' and public.is_admin());
-- create policy "admin manages images" on storage.objects for update using (bucket_id = 'product-images' and public.is_admin());
-- create policy "admin deletes images" on storage.objects for delete using (bucket_id = 'product-images' and public.is_admin());

-- ---------- Starter data -----------------------------------------------
insert into public.categories (name, slug, sort_order) values
  ('Cleansers','cleansers',1), ('Serums & oils','serums-oils',2),
  ('Moisturisers','moisturisers',3), ('Body care','body-care',4);