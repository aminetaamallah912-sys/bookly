create or replace function public.delete_owned_business(p_business_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  delete from public.businesses
  where id = p_business_id
    and owner_id = (select auth.uid());

  if not found then
    raise exception 'Business not found or access denied';
  end if;
end;
$function$;

revoke all on function public.delete_owned_business(uuid) from public;
revoke all on function public.delete_owned_business(uuid) from anon;
grant execute on function public.delete_owned_business(uuid) to authenticated;
