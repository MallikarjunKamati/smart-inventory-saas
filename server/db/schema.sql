-- Run once in Supabase: SQL Editor > New query > paste > Run
create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null, password_hash text not null,
  created_at timestamptz not null default now());
create unique index users_email_key on users (lower(email));

create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text, email text, address text, gstin text,
  logo_url text, image_url text, next_invoice_no integer not null default 1,
  created_at timestamptz not null default now());

create table memberships (
  user_id uuid not null references users on delete cascade,
  business_id uuid not null references businesses on delete cascade,
  role text not null check (role in ('Admin', 'Manager', 'Employee')),
  primary key (user_id, business_id));

create table categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  name text not null);
create unique index categories_name_key on categories (business_id, lower(name));

create table products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  category_id uuid references categories on delete set null,
  name text not null, image_url text,
  price numeric(12,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  reorder integer not null default 0 check (reorder >= 0),
  created_at timestamptz not null default now());
create index products_business_idx on products (business_id);

create table customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  name text not null, phone text, email text);
create table suppliers (like customers including all);

create table sales (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  customer_id uuid references customers on delete set null,
  invoice_no integer not null, sale_date date not null default current_date,
  total numeric(12,2) not null check (total >= 0),
  created_by uuid references users on delete set null,
  created_at timestamptz not null default now(),
  unique (business_id, invoice_no));
create table sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales on delete cascade,
  product_id uuid not null references products on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0));

create table purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  supplier_id uuid references suppliers on delete set null,
  purchase_date date not null default current_date,
  total numeric(12,2) not null check (total >= 0),
  created_by uuid references users on delete set null,
  created_at timestamptz not null default now());
create table purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references purchases on delete cascade,
  product_id uuid not null references products on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_cost numeric(12,2) not null check (unit_cost >= 0));

create table stock_movements (
  id bigint generated always as identity primary key,
  business_id uuid not null references businesses on delete cascade,
  product_id uuid not null references products on delete cascade,
  change integer not null,
  reason text not null check (reason in ('purchase', 'sale', 'adjustment', 'return')),
  ref_id uuid, user_id uuid references users on delete set null,
  created_at timestamptz not null default now());
create index stock_movements_product_idx on stock_movements (product_id);

-- Supabase exposes public tables through its own web API. Turning on row level security
-- with no policies blocks that API; this server connects with a role that bypasses it.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop; end $$;
create unique index if not exists products_category_name_key on products (business_id, coalesce(category_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
create unique index if not exists customers_name_key on customers (business_id, lower(name));
create unique index if not exists suppliers_name_key on suppliers (business_id, lower(name));
