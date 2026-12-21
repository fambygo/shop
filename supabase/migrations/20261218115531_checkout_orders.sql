-- Checkout with Paddle: orders, delivered credentials, webhook event log.
-- Run: supabase migration new checkout_orders   (then paste this in)
-- Prices are USD cents (products.price).
-- Paddle calls happen in Supabase Edge Functions, which use the service role.

-- ============================================================
-- 1. Orders
-- ============================================================
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  -- restrict: a buyer with orders can't be deleted by accident
  user_id uuid not null references auth.users (id) on delete restrict,
  -- restrict: a product with orders can't be deleted (make it a draft instead)
  product_id uuid not null references public.products (id) on delete restrict,
  -- snapshot at purchase time, so later edits don't change old orders
  product_name text not null,
  price_cents integer not null check (price_cents > 0),
  -- pending -> paid (webhook) -> delivered (admin typed the credentials)
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'delivered', 'expired', 'canceled')),
  -- Paddle transaction ID (txn_...), set once when checkout is created
  paddle_transaction_id text unique,
  expires_at timestamptz not null,
  paid_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create index orders_user_created_idx
  on public.orders (user_id, created_at desc);
create index orders_product_idx on public.orders (product_id);
-- the admin queue: paid orders still waiting for credentials
create index orders_waiting_idx on public.orders (paid_at)
  where status = 'paid';

alter table public.orders enable row level security;

create policy "read own orders or admin"
  on public.orders for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_admin())
  );

-- ============================================================
-- 2. Credentials the admin types for a paid order
-- ============================================================
create table public.order_credentials (
  order_id uuid primary key references public.orders (id),
  -- ordered list, e.g.
  -- [{"label":"Email","value":"a@b.c"},{"label":"Password","value":"..."}]
  -- (an array, not an object, so the display order is kept)
  fields jsonb not null check (
    jsonb_typeof(fields) = 'array' and jsonb_array_length(fields) >= 1
  ),
  delivered_by uuid references auth.users (id),
  delivered_at timestamptz not null default now()
);

alter table public.order_credentials enable row level security;

create policy "read own credentials or admin"
  on public.order_credentials for select to authenticated
  using (
    (select public.is_admin())
    or order_id in (
      select id from public.orders where user_id = (select auth.uid())
    )
  );
-- No insert/update/delete policies: writes go through deliver_order() only.

-- ============================================================
-- 3. Paddle webhook events (one row per event, so retries are ignored)
-- ============================================================
create table public.paddle_events (
  event_id text primary key,
  event_type text not null,
  occurred_at timestamptz not null,
  order_id uuid references public.orders (id),
  created_at timestamptz not null default now()
);

alter table public.paddle_events enable row level security;

create policy "admin reads paddle events"
  on public.paddle_events for select to authenticated
  using ((select public.is_admin()));

-- ============================================================
-- 4. Table permissions (RLS above then narrows them)
-- ============================================================
revoke all on public.orders, public.order_credentials, public.paddle_events
  from anon, authenticated;

grant select on public.orders, public.order_credentials,
  public.paddle_events to authenticated;

-- ============================================================
-- 5. Functions
-- ============================================================

-- Create an order. Errors the app should handle (error.message):
--   not_signed_in, too_many_open_orders, product_unavailable
create function public.create_order(p_product_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_product public.products;
  v_order public.orders;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  -- one request per user at a time, so the limit can't be bypassed
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));

  -- close this user's timed-out orders first
  update public.orders
     set status = 'expired'
   where user_id = v_user
     and status = 'pending'
     and expires_at <= now();

  -- max 2 open (unpaid) orders per user
  if (
    select count(*) from public.orders
     where user_id = v_user and status = 'pending'
  ) >= 2 then
    raise exception 'too_many_open_orders';
  end if;

  -- the price always comes from the products table
  select * into v_product
    from public.products
   where id = p_product_id and active;
  if not found then
    raise exception 'product_unavailable';
  end if;

  insert into public.orders (
    user_id, product_id, product_name, price_cents, expires_at
  )
  values (
    v_user, v_product.id, v_product.name, v_product.price,
    now() + interval '24 hours'
  )
  returning * into v_order;

  return v_order;
end $$;

-- User cancels an unpaid order.
create function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
     set status = 'canceled'
   where id = p_order_id
     and user_id = (select auth.uid())
     and status = 'pending';

  if not found then
    raise exception 'order_not_cancelable';
  end if;
end $$;

-- Admin types the credentials for a paid order (also used to edit them).
-- Errors: not_admin, order_not_found, order_not_paid, bad_fields
create function public.deliver_order(p_order_id uuid, p_fields jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if not (select public.is_admin()) then
    raise exception 'not_admin';
  end if;

  if p_fields is null
     or jsonb_typeof(p_fields) <> 'array'
     or jsonb_array_length(p_fields) = 0
     or exists (
       select 1 from jsonb_array_elements(p_fields) f
        where coalesce(btrim(f ->> 'label'), '') = ''
           or coalesce(btrim(f ->> 'value'), '') = ''
     ) then
    raise exception 'bad_fields';
  end if;

  select status into v_status
    from public.orders
   where id = p_order_id
   for update;
  if not found then
    raise exception 'order_not_found';
  end if;
  if v_status not in ('paid', 'delivered') then
    raise exception 'order_not_paid';
  end if;

  insert into public.order_credentials (order_id, fields, delivered_by)
  values (p_order_id, p_fields, (select auth.uid()))
  on conflict (order_id) do update
    set fields = excluded.fields,
        delivered_by = excluded.delivered_by;

  update public.orders
     set status = 'delivered',
         delivered_at = coalesce(delivered_at, now())
   where id = p_order_id;
end $$;

-- SERVER ONLY (service role): remember which Paddle transaction belongs
-- to an order. Can be set once; reuse the same transaction afterwards.
create function public.attach_paddle_transaction(
  p_order_id uuid,
  p_transaction_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
     set paddle_transaction_id = p_transaction_id
   where id = p_order_id
     and status = 'pending'
     and paddle_transaction_id is null;

  if not found then
    raise exception 'cannot_attach';
  end if;
end $$;

-- SERVER ONLY (service role): the webhook says this transaction is paid.
-- Safe to call twice. Late or canceled orders are still honored, because
-- the money was taken.
create function public.mark_order_paid(
  p_order_id uuid,
  p_transaction_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
     set status = 'paid', paid_at = now()
   where id = p_order_id
     and paddle_transaction_id = p_transaction_id
     and status in ('pending', 'expired', 'canceled');

  if found then
    return;
  end if;

  -- already paid or delivered with the same transaction: a repeat, fine
  if exists (
    select 1 from public.orders
     where id = p_order_id
       and paddle_transaction_id = p_transaction_id
       and status in ('paid', 'delivered')
  ) then
    return;
  end if;

  raise exception 'order_not_found';
end $$;

-- ============================================================
-- 6. Who may call what
-- ============================================================
revoke execute on function public.create_order(uuid)
  from public, anon, authenticated;
revoke execute on function public.cancel_order(uuid)
  from public, anon, authenticated;
revoke execute on function public.deliver_order(uuid, jsonb)
  from public, anon, authenticated;
revoke execute on function public.attach_paddle_transaction(uuid, text)
  from public, anon, authenticated;
revoke execute on function public.mark_order_paid(uuid, text)
  from public, anon, authenticated;

-- signed-in users (deliver_order checks is_admin() inside)
grant execute on function public.create_order(uuid) to authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;
grant execute on function public.deliver_order(uuid, jsonb) to authenticated;

-- server only
grant execute on function public.attach_paddle_transaction(uuid, text)
  to service_role;
grant execute on function public.mark_order_paid(uuid, text) to service_role;
