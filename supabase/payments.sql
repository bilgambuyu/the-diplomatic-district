-- The Diplomatic District: Stripe payments.
-- Run once in Supabase > SQL Editor, after schema.sql and admin.sql.
-- Browsers never mark an order paid. Only the stripe-webhook Edge Function,
-- after verifying Stripe's signature, may call mark_order_paid below.

alter table public.orders add column if not exists stripe_session_id text not null default '';
alter table public.orders add column if not exists stripe_payment_intent_id text not null default '';
alter table public.orders add column if not exists payment_status text not null default 'unpaid'
  check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'expired'));
alter table public.orders add column if not exists paid_at timestamptz;

create index if not exists orders_stripe_session on public.orders (stripe_session_id) where stripe_session_id <> '';

-- Shown to the customer and the dashboard so nobody has to guess the payment state.
create or replace function public.order_json(o public.orders, with_address boolean) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'number', o.number, 'created_at', o.created_at, 'status', o.status, 'paid', o.paid, 'ship_method', o.ship_method,
    'items_cents', o.items_cents, 'ship_cents', o.ship_cents, 'total_cents', o.total_cents,
    'carrier', o.carrier, 'tracking_number', o.tracking_number, 'tracking_url', o.tracking_url,
    'delivered_at', o.delivered_at, 'withdrawn_at', o.withdrawn_at,
    'payment_status', o.payment_status, 'paid_at', o.paid_at,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('sku', i.sku, 'name', i.name, 'size', i.size, 'qty', i.qty, 'price_cents', i.price_cents) order by i.id), '[]') from public.order_items i where i.order_id = o.id),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('status', e.status, 'at', e.at) order by e.id), '[]') from public.order_events e where e.order_id = o.id)
  ) || case when with_address then jsonb_build_object('email', o.email, 'full_name', o.full_name, 'phone', o.phone, 'street', o.street, 'zip', o.zip, 'city', o.city, 'country', o.country) else '{}' end
$$;

-- What the create-checkout Edge Function (service role) needs: the saved order and its lines.
create function public.checkout_order(p_number text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare o public.orders;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'not_allowed'; end if;
  select * into o from public.orders where number = upper(trim(p_number));
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object(
    'number', o.number, 'email', o.email, 'full_name', o.full_name, 'user_id', o.user_id,
    'total_cents', o.total_cents, 'items_cents', o.items_cents, 'ship_cents', o.ship_cents,
    'ship_method', o.ship_method, 'status', o.status, 'paid', o.paid, 'payment_status', o.payment_status,
    'stripe_session_id', o.stripe_session_id,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('sku', i.sku, 'name', i.name, 'size', i.size, 'qty', i.qty, 'price_cents', i.price_cents) order by i.id), '[]') from public.order_items i where i.order_id = o.id));
end $$;

-- Records which Stripe Checkout Session belongs to an order. Service role only.
create function public.set_order_checkout(p_number text, p_session text) returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'not_allowed'; end if;
  select * into o from public.orders where number = upper(trim(p_number)) for update;
  if not found then raise exception 'not_found'; end if;
  if o.paid then raise exception 'already_paid'; end if;
  if o.stripe_session_id = p_session then return; end if;
  update public.orders set stripe_session_id = p_session, payment_status = 'pending' where id = o.id;
end $$;

-- The only way an order becomes paid online. Called by the verified webhook.
-- The amount and currency are checked again here against the saved order.
create function public.mark_order_paid(p_session text, p_payment_intent text, p_amount_cents int, p_currency text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'not_allowed'; end if;
  select * into o from public.orders where stripe_session_id = p_session for update;
  if not found then raise exception 'not_found'; end if;
  if o.paid then return jsonb_build_object('number', o.number, 'already_paid', true); end if;
  if p_amount_cents is null or p_amount_cents <> o.total_cents or lower(coalesce(p_currency, '')) <> 'eur' then
    raise exception 'amount_mismatch';
  end if;
  update public.orders
  set paid = true, payment_status = 'paid', paid_at = now(),
      stripe_payment_intent_id = coalesce(nullif(p_payment_intent, ''), stripe_payment_intent_id)
  where id = o.id;
  return jsonb_build_object('number', o.number, 'already_paid', false);
end $$;

-- Checkout finished without payment, or the session expired. Service role only.
create function public.mark_order_payment(p_session text, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.role() is distinct from 'service_role' then raise exception 'not_allowed'; end if;
  if p_status not in ('failed', 'expired', 'unpaid') then raise exception 'invalid'; end if;
  update public.orders set payment_status = p_status
  where stripe_session_id = p_session and not paid;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.catalogue(), public.track_order(text, text), public.request_withdrawal(text, text), public.product_stats(), public.product_reviews(text) to anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, jsonb, text), public.my_profile(), public.save_profile(jsonb), public.save_saved(text[]), public.my_orders(), public.cancel_order(text), public.claim_orders(), public.delete_my_account(), public.save_review(text, int, text), public.delete_review(text) to authenticated;
grant execute on function public.is_admin(), public.admin_data(), public.admin_order(text, jsonb), public.admin_product(jsonb), public.admin_review(bigint, boolean), public.admin_delivery(jsonb) to authenticated;
-- checkout_order, set_order_checkout, mark_order_paid and mark_order_payment keep the
-- default EXECUTE for PUBLIC revoked above by the revoke-all, so only the service role
-- (which bypasses grants) can call them from the Edge Functions.
