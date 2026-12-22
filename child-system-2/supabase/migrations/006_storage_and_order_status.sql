-- 006_storage_and_order_status.sql — Product Images Storage Bucket & Manager Policies
-- Documents the `product-images` public bucket created for Allure product photos.
-- Replaces inline base64 data URIs (20.3 MB payload) with CDN-cached Storage URLs (<150 KB payload).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "public_read_product_images" on storage.objects;
create policy "public_read_product_images"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "manager_insert_product_images" on storage.objects;
create policy "manager_insert_product_images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_manager());

drop policy if exists "manager_update_product_images" on storage.objects;
create policy "manager_update_product_images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_manager());

drop policy if exists "manager_delete_product_images" on storage.objects;
create policy "manager_delete_product_images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_manager());
