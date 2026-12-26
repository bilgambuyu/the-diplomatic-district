-- The Diplomatic District: shop dashboard.
-- Run once in Supabase > SQL Editor, after schema.sql and before products.sql.
-- Then make yourself an admin (see SETUP.md). Every function here first checks that the caller is on the admin list.

create table public.admins (user_id uuid primary key references auth.users (id) on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- data holds what the shop shows: address, category, text, colour, dress codes, facts, photos.
alter table public.products add column if not exists data jsonb not null default '{}';
alter table public.products add column if not exists position int not null default 0;
alter table public.orders add column if not exists withdrawal_done_at timestamptz;

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a join auth.users u on u.id = a.user_id where a.user_id = auth.uid() and u.email_confirmed_at is not null)
$$;
create function public.need_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin if not public.is_admin() then raise exception 'not_admin'; end if; end $$;

-- What visitors may see: products on sale, and delivery prices.
create function public.catalogue() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'products', coalesce((select jsonb_agg(p.data || jsonb_build_object('sku', p.sku, 'name', p.name, 'price_cents', p.price_cents, 'sizes', to_jsonb(p.sizes)) order by p.position, p.sku) from public.products p where p.active and p.data <> '{}'), '[]'),
    'delivery', (select jsonb_build_object('standard', s.standard_cents, 'express', s.express_cents, 'freeFrom', s.free_from_cents) from public.shop_settings s))
$$;

-- The latest 2000 orders and everything the dashboard lists.
create function public.admin_data() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.need_admin();
  return jsonb_build_object(
    'orders', (select coalesce(jsonb_agg(public.order_json(o, true) || jsonb_build_object('withdrawal_done_at', o.withdrawal_done_at) order by o.created_at desc), '[]') from (select * from public.orders order by created_at desc limit 2000) o),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('email', lower(u.email), 'full_name', p.full_name, 'phone', p.phone, 'city', p.city, 'country', p.country)), '[]') from public.profiles p join auth.users u on u.id = p.id),
    'reviews', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'sku', r.sku, 'name', p.full_name, 'rating', r.rating, 'body', r.body, 'hidden', r.hidden, 'at', r.created_at) order by r.created_at desc), '[]') from (select * from public.reviews order by created_at desc limit 1000) r left join public.profiles p on p.id = r.user_id),
    'products', (select coalesce(jsonb_agg(p.data || jsonb_build_object('sku', p.sku, 'name', p.name, 'price_cents', p.price_cents, 'sizes', to_jsonb(p.sizes), 'active', p.active) order by p.position, p.sku), '[]') from public.products p),
    'delivery', (select jsonb_build_object('standard', s.standard_cents, 'express', s.express_cents, 'freeFrom', s.free_from_cents) from public.shop_settings s));
end $$;

-- Status, tracking, paid, and "withdrawal handled". Going back a step also removes the later steps from the customer's history.
create function public.admin_order(p_number text, p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders; s text := p ->> 'status'; first_id bigint;
begin
  perform public.need_admin();
  select * into o from public.orders where number = p_number for update;
  if not found then raise exception 'not_found'; end if;
  if s = 'cancelled' and o.status = 'delivered' then raise exception 'too_late'; end if;
  if s is not null and s <> o.status then select min(id) into first_id from public.order_events where order_id = o.id and status = s; end if;
  update public.orders set
    status = coalesce(s, status), delivered_at = case when s is not null and s <> 'delivered' then null else delivered_at end,
    carrier = left(trim(coalesce(p ->> 'carrier', carrier)), 80), tracking_number = left(trim(coalesce(p ->> 'tracking_number', tracking_number)), 80), tracking_url = left(trim(coalesce(p ->> 'tracking_url', tracking_url)), 500),
    paid = coalesce((p ->> 'paid')::boolean, paid),
    withdrawal_done_at = case when withdrawn_at is null then null when p ->> 'withdrawal_done' = 'true' then coalesce(withdrawal_done_at, now()) when p ->> 'withdrawal_done' = 'false' then null else withdrawal_done_at end
  where id = o.id;
  if first_id is not null then delete from public.order_events where order_id = o.id and id > first_id; end if;
end $$;

create function public.admin_product(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare d jsonb := p - array['sku', 'name', 'price_cents', 'sizes', 'active'];
begin
  perform public.need_admin();
  if coalesce(p ->> 'sku', '') !~ '^TDD-\d{3,5}$' or length(trim(coalesce(p ->> 'name', ''))) not between 1 and 120 or coalesce(p ->> 'price_cents', '') !~ '^\d{1,8}$'
    or coalesce(d ->> 'slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or coalesce(d ->> 'cat', '') !~ '^[a-z]+$' or coalesce(d ->> 'colour', '') !~ '^[A-Za-z][A-Za-z -]{0,30}$'
    or jsonb_typeof(d -> 'photos') is distinct from 'array' or jsonb_array_length(d -> 'photos') not between 1 and 20 or length(d::text) > 20000
    or exists (select 1 from jsonb_array_elements_text(d -> 'photos') f where f !~ '^(img/products/|https://)[A-Za-z0-9._~/%:-]+$')
    or exists (select 1 from public.products x where x.data ->> 'slug' = d ->> 'slug' and x.sku <> p ->> 'sku') then raise exception 'invalid'; end if;
  insert into public.products (sku, name, price_cents, sizes, active, data, position)
  values (p ->> 'sku', trim(p ->> 'name'), (p ->> 'price_cents')::int, coalesce((select array_agg(left(x, 10)) from jsonb_array_elements_text(p -> 'sizes') x), '{}'), coalesce((p ->> 'active')::boolean, true), d, 0)
  on conflict (sku) do update set name = excluded.name, price_cents = excluded.price_cents, sizes = excluded.sizes, active = excluded.active, data = excluded.data;
end $$;

create function public.admin_review(p_id bigint, p_hidden boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.need_admin();
  update public.reviews set hidden = p_hidden where id = p_id;
end $$;

create function public.admin_delivery(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.need_admin();
  if coalesce(p ->> 'standard', '') !~ '^\d{1,6}$' or coalesce(p ->> 'express', '') !~ '^\d{1,6}$' or coalesce(p ->> 'freeFrom', '') !~ '^\d{1,8}$' then raise exception 'invalid'; end if;
  update public.shop_settings set standard_cents = (p ->> 'standard')::int, express_cents = (p ->> 'express')::int, free_from_cents = (p ->> 'freeFrom')::int where id;
end $$;

revoke execute on function public.is_admin(), public.need_admin(), public.catalogue(), public.admin_data(), public.admin_order(text, jsonb), public.admin_product(jsonb), public.admin_review(bigint, boolean), public.admin_delivery(jsonb) from public, anon, authenticated;
grant execute on function public.catalogue() to anon, authenticated;
grant execute on function public.is_admin(), public.admin_data(), public.admin_order(text, jsonb), public.admin_product(jsonb), public.admin_review(bigint, boolean), public.admin_delivery(jsonb) to authenticated;

-- A public folder for product photos that only admins can add to.
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('products', 'products', true, 3145728, array['image/webp', 'image/jpeg']) on conflict (id) do nothing;
    execute 'create policy "Shop admins add product photos" on storage.objects for insert to authenticated with check (bucket_id = ''products'' and public.is_admin())';
  end if;
end $$;
