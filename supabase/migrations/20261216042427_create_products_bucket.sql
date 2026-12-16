insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 2621440, array['image/webp'])
on conflict (id) do nothing;

create policy "Admins can view product images"
on storage.objects for select to authenticated
using (bucket_id = 'products' and (select public.is_admin()));

create policy "Admins can upload product images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'products'
  and (select public.is_admin())
  and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
);

create policy "Admins can update product images"
on storage.objects for update to authenticated
using (bucket_id = 'products' and (select public.is_admin()))
with check (bucket_id = 'products' and (select public.is_admin()));

create policy "Admins can delete product images"
on storage.objects for delete to authenticated
using (bucket_id = 'products' and (select public.is_admin()));
