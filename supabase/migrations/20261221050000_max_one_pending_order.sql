-- Max open (unpaid) orders per user: 2 -> 1.
-- Same function as in 20261218115531_checkout_orders.sql, only the limit changes.
-- create or replace keeps the existing grants (authenticated only).

create or replace function public.create_order(p_product_id uuid)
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

  -- max 1 open (unpaid) order per user
  if (
    select count(*) from public.orders
     where user_id = v_user and status = 'pending'
  ) >= 1 then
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
