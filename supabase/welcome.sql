-- The Diplomatic District: welcome email.
-- Run once in Supabase > SQL Editor, after schema.sql. Running it again changes nothing.
-- Only the welcome-email Edge Function may call the two functions below.

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'welcomed_at') then
    alter table public.profiles add column welcomed_at timestamptz;
    -- People who registered before today already know the shop, so they get no late welcome.
    update public.profiles set welcomed_at = now();
  end if;
end $$;

-- Marks the customer as welcomed and returns the first-time answer once only, so nobody gets two emails.
create or replace function public.claim_welcome(p_user uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'not_allowed'; end if;
  update public.profiles set welcomed_at = now() where id = p_user and welcomed_at is null returning full_name into n;
  if not found then return null; end if;
  return jsonb_build_object('full_name', n);
end $$;

-- Sending failed: the next visit tries again.
create or replace function public.release_welcome(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.role() is distinct from 'service_role' then raise exception 'not_allowed'; end if;
  update public.profiles set welcomed_at = null where id = p_user;
end $$;

revoke all on function public.claim_welcome(uuid), public.release_welcome(uuid) from public, anon, authenticated;
grant execute on function public.claim_welcome(uuid), public.release_welcome(uuid) to service_role;
