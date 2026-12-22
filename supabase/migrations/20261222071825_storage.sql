-- Buckets and object policies. Every object lives at <store_id>/<file>.
-- Size and MIME limits are enforced by the Storage service itself.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('store-logos', 'store-logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']),
  ('product-images', 'product-images', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('generated-posters', 'generated-posters', false, 20971520,
    array['image/png', 'image/jpeg', 'application/pdf'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets serve files by URL without a policy, so visitors can view an
-- image but cannot list a bucket. Nothing below is granted to anon.

create policy "kp read own objects" on storage.objects for select to authenticated using (
  bucket_id in ('store-logos', 'product-images', 'generated-posters')
  and ((storage.foldername(name))[1] = (select private.my_store_id())::text
       or (select private.is_admin())));

create policy "kp active owner uploads" on storage.objects for insert to authenticated with check (
  bucket_id in ('store-logos', 'product-images', 'generated-posters')
  and (storage.foldername(name))[1] = (select private.my_active_store_id())::text);

create policy "kp active owner updates" on storage.objects for update to authenticated
  using (bucket_id in ('store-logos', 'product-images')
    and (storage.foldername(name))[1] = (select private.my_active_store_id())::text)
  with check (bucket_id in ('store-logos', 'product-images')
    and (storage.foldername(name))[1] = (select private.my_active_store_id())::text);

create policy "kp active owner deletes" on storage.objects for delete to authenticated using (
  bucket_id in ('store-logos', 'product-images', 'generated-posters')
  and (storage.foldername(name))[1] = (select private.my_active_store_id())::text);

-- Admins manage logos for any store that exists. objects.name is spelled out
-- because a bare name inside the subquery would mean stores.name.
create policy "kp admin uploads logos" on storage.objects for insert to authenticated with check (
  bucket_id = 'store-logos' and (select private.is_admin())
  and exists (select 1 from public.stores s where s.id::text = (storage.foldername(objects.name))[1]));
create policy "kp admin updates logos" on storage.objects for update to authenticated
  using (bucket_id = 'store-logos' and (select private.is_admin()))
  with check (bucket_id = 'store-logos' and (select private.is_admin())
    and exists (select 1 from public.stores s where s.id::text = (storage.foldername(objects.name))[1]));
create policy "kp admin deletes logos" on storage.objects for delete to authenticated using (
  bucket_id = 'store-logos' and (select private.is_admin()));
