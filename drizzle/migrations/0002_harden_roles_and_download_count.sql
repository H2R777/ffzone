create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    _user_id = (select auth.uid())
    and exists (select 1 from public.user_roles where user_id = _user_id and role = _role),
    false
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create function public.redeem_download_ticket(_ticket_id uuid, _min_age_seconds integer)
returns text
language plpgsql
set search_path = public
as $$
declare
  _file uuid;
begin
  update public.download_tickets
     set used_at = now()
   where id = _ticket_id
     and used_at is null
     and created_at <= now() - make_interval(secs => greatest(_min_age_seconds, 0))
  returning file_id into _file;

  if _file is null then
    if exists (select 1 from public.download_tickets where id = _ticket_id and used_at is null) then
      return 'too_early';
    end if;
    return 'invalid';
  end if;

  update public.files set download_count = download_count + 1 where id = _file;
  return 'ok';
end
$$;
revoke execute on function public.redeem_download_ticket(uuid, integer) from public, anon, authenticated;
grant execute on function public.redeem_download_ticket(uuid, integer) to service_role;

drop function public.increment_download_count(uuid);