-- The Diplomatic District: accounts and orders.
-- Run once in Supabase > SQL Editor, then run products.sql.
-- Browsers can never read or write these tables directly. They can only call the
-- functions at the end, which check who is asking and work out every price here.

create table public.products (
  sku text primary key,
  name text not null,
  price_cents int not null check (price_cents >= 0),
  sizes text[] not null default '{}',
  active boolean not null default true
);

create table public.shop_settings (
  id boolean primary key default true check (id),
  standard_cents int not null default 490,
  express_cents int not null default 1290,
  free_from_cents int not null default 8000
);
insert into public.shop_settings default values;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  -- a small square picture, already shrunk by the shop
  photo text not null default '' check (photo = '' or (length(photo) <= 150000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$')),
  street text not null default '',
  zip text not null default '',
  city text not null default '',
  country text not null default 'Austria',
  saved text[] not null default '{}'
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  request_key uuid not null unique,
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  full_name text not null,
  phone text not null default '',
  street text not null,
  zip text not null,
  city text not null,
  country text not null,
  ship_method text not null check (ship_method in ('standard', 'express')),
  items_cents int not null,
  ship_cents int not null,
  total_cents int not null,
  paid boolean not null default false,
  status text not null default 'received' check (status in ('received', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  carrier text not null default '',
  tracking_number text not null default '',
  tracking_url text not null default '' check (tracking_url = '' or tracking_url like 'https://%'),
  delivered_at timestamptz,
  withdrawn_at timestamptz,
  created_at timestamptz not null default now()
);
create index orders_user on public.orders (user_id, created_at desc);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  sku text not null,
  name text not null,
  size text not null default '',
  qty int not null check (qty between 1 and 20),
  price_cents int not null
);
create index order_items_order on public.order_items (order_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null,
  at timestamptz not null default now()
);
create index order_events_order on public.order_events (order_id);

alter table public.products enable row level security;
alter table public.shop_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
revoke all on public.products, public.shop_settings, public.profiles, public.orders, public.order_items, public.order_events from anon, authenticated;

-- Every status change is dated, so the tracking page always has a history.
create function public.log_order_status() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, status) values (new.id, new.status);
    if new.status = 'delivered' and new.delivered_at is null then
      update public.orders set delivered_at = now() where id = new.id;
    end if;
  end if;
  return null;
end $$;
create trigger order_status after insert or update of status on public.orders for each row execute function public.log_order_status();

create function public.new_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function public.new_profile();

create function public.order_json(o public.orders, with_address boolean) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'number', o.number, 'created_at', o.created_at, 'status', o.status, 'paid', o.paid, 'ship_method', o.ship_method,
    'items_cents', o.items_cents, 'ship_cents', o.ship_cents, 'total_cents', o.total_cents,
    'carrier', o.carrier, 'tracking_number', o.tracking_number, 'tracking_url', o.tracking_url,
    'delivered_at', o.delivered_at, 'withdrawn_at', o.withdrawn_at,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('sku', i.sku, 'name', i.name, 'size', i.size, 'qty', i.qty, 'price_cents', i.price_cents) order by i.id), '[]') from public.order_items i where i.order_id = o.id),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('status', e.status, 'at', e.at) order by e.id), '[]') from public.order_events e where e.order_id = o.id)
  ) || case when with_address then jsonb_build_object('email', o.email, 'full_name', o.full_name, 'phone', o.phone, 'street', o.street, 'zip', o.zip, 'city', o.city, 'country', o.country) else '{}' end
$$;

create function public.my_profile() returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(p) - 'id' from public.profiles p where p.id = auth.uid()
$$;

create function public.save_profile(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  update public.profiles set
    full_name = left(coalesce(p ->> 'full_name', full_name), 120), phone = left(coalesce(p ->> 'phone', phone), 40), photo = coalesce(p ->> 'photo', photo),
    street = left(coalesce(p ->> 'street', street), 200), zip = left(coalesce(p ->> 'zip', zip), 20),
    city = left(coalesce(p ->> 'city', city), 100), country = left(coalesce(p ->> 'country', country), 80)
  where id = auth.uid();
end $$;

create function public.save_saved(p_skus text[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  update public.profiles set saved = coalesce((select array_agg(s.sku) from public.products s where s.sku = any (p_skus)), '{}') where id = auth.uid();
end $$;

create function public.my_orders() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.order_json(o, true) order by o.created_at desc), '[]') from public.orders o where o.user_id = auth.uid()
$$;

-- p_key is made once per checkout, so a double tap or a retry never creates two orders.
create function public.place_order(p_key uuid, p_items jsonb, p_contact jsonb, p_ship text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  o public.orders; l jsonb; pr public.products; st public.shop_settings; q int; sz text; sum_cents int := 0; ship int; num text := ''; b bytea; f text;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  if p_key is null then raise exception 'invalid'; end if;
  select * into o from public.orders where request_key = p_key and user_id = auth.uid();
  if found then return jsonb_build_object('number', o.number, 'total_cents', o.total_cents); end if;
  if p_ship is null or p_ship not in ('standard', 'express') or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then raise exception 'invalid'; end if;
  foreach f in array array['email', 'full_name', 'street', 'zip', 'city', 'country'] loop
    if coalesce(trim(p_contact ->> f), '') = '' or length(p_contact ->> f) > 200 then raise exception 'invalid'; end if;
  end loop;
  if (p_contact ->> 'email') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid'; end if;
  b := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  for q in 0..9 loop num := num || substr('23456789ABCDEFGHJKMNPQRSTUVWXYZ', get_byte(b, case when q < 6 then q else q + 3 end) % 31 + 1, 1); end loop;
  num := 'DD-' || substr(num, 1, 5) || '-' || substr(num, 6);
  insert into public.orders (number, request_key, user_id, email, full_name, phone, street, zip, city, country, ship_method, items_cents, ship_cents, total_cents)
  values (num, p_key, auth.uid(), lower(trim(p_contact ->> 'email')), trim(p_contact ->> 'full_name'), left(trim(coalesce(p_contact ->> 'phone', '')), 40), trim(p_contact ->> 'street'), trim(p_contact ->> 'zip'), trim(p_contact ->> 'city'), trim(p_contact ->> 'country'), p_ship, 0, 0, 0) returning * into o;
  for l in select * from jsonb_array_elements(p_items) loop
    select * into pr from public.products where sku = l ->> 'sku' and active;
    if not found then raise exception 'unavailable'; end if;
    if coalesce(l ->> 'qty', '') !~ '^\d{1,2}$' then raise exception 'invalid'; end if;
    q := (l ->> 'qty')::int; sz := coalesce(l ->> 'size', '');
    if q not between 1 and 20 then raise exception 'invalid'; end if;
    if cardinality(pr.sizes) > 0 and not (sz = any (pr.sizes)) then raise exception 'unavailable'; end if;
    if cardinality(pr.sizes) = 0 then sz := ''; end if;
    insert into public.order_items (order_id, sku, name, size, qty, price_cents) values (o.id, pr.sku, pr.name, sz, q, pr.price_cents);
    sum_cents := sum_cents + q * pr.price_cents;
  end loop;
  select * into st from public.shop_settings;
  ship := case when p_ship = 'express' then st.express_cents when sum_cents >= st.free_from_cents then 0 else st.standard_cents end;
  update public.orders set items_cents = sum_cents, ship_cents = ship, total_cents = sum_cents + ship where id = o.id returning * into o;
  return jsonb_build_object('number', o.number, 'total_cents', o.total_cents);
exception when unique_violation then
  select * into o from public.orders where request_key = p_key and user_id = auth.uid();
  if found then return jsonb_build_object('number', o.number, 'total_cents', o.total_cents); end if;
  raise;
end $$;

-- Works without signing in. Needs both the order number and the email, and leaves out the address.
create function public.track_order(p_number text, p_email text) returns jsonb language sql stable security definer set search_path = '' as $$
  select public.order_json(o, false) from public.orders o where o.number = upper(trim(p_number)) and o.email = lower(trim(p_email))
$$;

create function public.cancel_order(p_number text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'cancelled' where number = p_number and user_id = auth.uid() and status = 'received';
  if not found then raise exception 'too_late'; end if;
end $$;

create function public.request_withdrawal(p_number text, p_email text) returns timestamptz language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where number = upper(trim(p_number)) and email = lower(trim(p_email)) for update;
  if not found then raise exception 'not_found'; end if;
  if o.withdrawn_at is not null then return o.withdrawn_at; end if;
  if o.status = 'cancelled' then raise exception 'not_found'; end if;
  if o.delivered_at < now() - interval '15 days' then raise exception 'too_late'; end if;
  update public.orders set withdrawn_at = now() where id = o.id returning * into o;
  return o.withdrawn_at;
end $$;

-- Orders without a login (for example after an account was deleted) join an account once its email is confirmed.
create function public.claim_orders() returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.orders o set user_id = u.id from auth.users u
  where u.id = auth.uid() and u.email_confirmed_at is not null and o.user_id is null and o.email = lower(u.email);
  get diagnostics n = row_count; return n;
end $$;

-- Removes the login and profile. Orders stay for the shop's accounts, no longer linked to a login.
create function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.track_order(text, text), public.request_withdrawal(text, text) to anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, jsonb, text), public.my_profile(), public.save_profile(jsonb), public.save_saved(text[]), public.my_orders(), public.cancel_order(text), public.claim_orders(), public.delete_my_account() to authenticated;
