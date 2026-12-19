create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.files (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('3d', 'aim-drag', 'obb', 'more')),
  name text not null,
  description text not null default '',
  image_path text,
  file_path text not null,
  file_name text not null,
  size_bytes bigint not null default 0,
  download_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index files_section_created_idx on public.files (section, created_at desc, id);
grant select on public.files to anon;
grant select, insert, update, delete on public.files to authenticated;
grant all on public.files to service_role;
alter table public.files enable row level security;
create policy "Anyone can read files" on public.files
  for select to anon, authenticated using (true);
create policy "Admins can add files" on public.files
  for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can edit files" on public.files
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete files" on public.files
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.download_tickets (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.files(id) on delete cascade,
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index download_tickets_file_id_idx on public.download_tickets (file_id);
grant all on public.download_tickets to service_role;
alter table public.download_tickets enable row level security;

create or replace function public.increment_download_count(_file_id uuid)
returns void
language sql
set search_path = public
as $$
  update public.files set download_count = download_count + 1 where id = _file_id
$$;
revoke execute on function public.increment_download_count(uuid) from public, anon, authenticated;
grant execute on function public.increment_download_count(uuid) to service_role;

create policy "Admins can read site files" on storage.objects
  for select to authenticated
  using (bucket_id in ('downloads', 'file-images') and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can upload site files" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('downloads', 'file-images') and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can replace site files" on storage.objects
  for update to authenticated
  using (bucket_id in ('downloads', 'file-images') and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id in ('downloads', 'file-images') and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete site files" on storage.objects
  for delete to authenticated
  using (bucket_id in ('downloads', 'file-images') and (select public.has_role((select auth.uid()), 'admin')));

insert into public.user_roles (user_id, role)
values ('cc3c761c-49b2-4206-8f9b-bd003a24e2f2', 'admin')
on conflict (user_id, role) do nothing;