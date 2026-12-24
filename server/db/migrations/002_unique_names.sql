f-- Run once in Supabase SQL Editor. Sales and purchases find products, customers and suppliers by name.
create unique index if not exists products_name_key on products (business_id, lower(name));
create unique index if not exists customers_name_key on customers (business_id, lower(name));
create unique index if not exists suppliers_name_key on suppliers (business_id, lower(name));
