alter table public.products drop column currency;

-- Slug can be set on insert but never updated
revoke update on public.products from authenticated;
grant update (name, description, price, image, active) on public.products to authenticated;
