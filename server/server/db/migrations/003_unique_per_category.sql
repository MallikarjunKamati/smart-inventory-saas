-- Run once in Supabase SQL Editor. Replaces the "one name per shop" rule for products
-- with "one name per category", so the same name can exist in different categories.
drop index if exists products_name_key;
create unique index if not exists products_category_name_key
  on products (business_id, coalesce(category_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
