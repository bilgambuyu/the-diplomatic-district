-- The Diplomatic District: tells support@ about every order.
-- Run once in Supabase > SQL Editor, after schema.sql and payments.sql, once the
-- welcome-email Edge Function is deployed. Running it again changes nothing.
-- One email when an order is placed, one when Stripe confirms the payment.
-- Email trouble never blocks an order: anything not sent is tried again every 10 minutes.

create extension if not exists pg_net;
create extension if not exists pg_cron;

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'orders' and column_name = 'notified_new_at') then
    alter table public.orders add column notified_new_at timestamptz, add column notified_paid_at timestamptz;
    -- Orders from before today are already known.
    update public.orders set notified_new_at = now(), notified_paid_at = now();
  end if;
end $$;

-- Asks the Edge Function to write to support@. It sends only the order number.
create or replace function public.ask_order_email(p_number text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://bmexlmqrjgwdapwpoqvf.supabase.co/functions/v1/welcome-email',
    body := jsonb_build_object('order', p_number),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 10000);
exception when others then raise warning 'order email not asked for: %', sqlerrm;
end $$;

create or replace function public.order_email_trigger() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform public.ask_order_email(new.number); return null; end $$;

-- Runs when the whole order is saved, so the items and the total are there.
drop trigger if exists order_email_new on public.orders;
create constraint trigger order_email_new after insert on public.orders deferrable initially deferred
  for each row execute function public.order_email_trigger();

drop trigger if exists order_email_paid on public.orders;
create trigger order_email_paid after update of payment_status on public.orders
  for each row when (new.payment_status = 'paid' and old.payment_status is distinct from 'paid') execute function public.order_email_trigger();

-- Hands out each notice once, so nobody can make the shop send it twice.
create or replace function public.claim_order_email(p_number text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders; k text;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'not_allowed'; end if;
  select * into o from public.orders where number = p_number for update;
  if not found then return null; end if;
  if o.payment_status = 'paid' and o.notified_paid_at is null then
    k := 'paid'; update public.orders set notified_paid_at = now(), notified_new_at = coalesce(notified_new_at, now()) where id = o.id;
  elsif o.notified_new_at is null then
    k := 'new'; update public.orders set notified_new_at = now() where id = o.id;
  else return null; end if;
  return jsonb_build_object('kind', k, 'order', public.order_json(o, true));
end $$;

-- Sending failed: the next round tries again.
create or replace function public.release_order_email(p_number text, p_kind text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.role() is distinct from 'service_role' then raise exception 'not_allowed'; end if;
  if p_kind = 'paid' then update public.orders set notified_paid_at = null where number = p_number;
  else update public.orders set notified_new_at = null where number = p_number; end if;
end $$;

create or replace function public.order_email_retry() returns void language sql security definer set search_path = '' as $$
  select public.ask_order_email(number) from public.orders
  where created_at > now() - interval '14 days' and created_at < now() - interval '2 minutes'
    and (notified_new_at is null or (payment_status = 'paid' and notified_paid_at is null))
  order by created_at limit 20
$$;

revoke all on function public.ask_order_email(text), public.order_email_trigger(), public.claim_order_email(text), public.release_order_email(text, text), public.order_email_retry() from public, anon, authenticated;
grant execute on function public.claim_order_email(text), public.release_order_email(text, text) to service_role;

select cron.schedule('order-email-retry', '*/10 * * * *', 'select public.order_email_retry()');
