alter table public.files add column external_url text;
alter table public.files alter column file_path drop not null;
alter table public.files alter column file_name drop not null;
alter table public.files add constraint files_external_url_https check (external_url is null or external_url ~ '^https://');
alter table public.files add constraint files_has_source check (external_url is not null or file_path is not null);