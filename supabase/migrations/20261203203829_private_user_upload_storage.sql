insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('alltradesview-private','alltradesview-private',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
create policy private_files_select_own on storage.objects for select to authenticated
using(bucket_id='alltradesview-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy private_files_insert_own on storage.objects for insert to authenticated
with check(bucket_id='alltradesview-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy private_files_update_own on storage.objects for update to authenticated
using(bucket_id='alltradesview-private' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check(bucket_id='alltradesview-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy private_files_delete_own on storage.objects for delete to authenticated
using(bucket_id='alltradesview-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
