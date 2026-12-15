-- OPTIONAL: run in Supabase SQL Editor AFTER reviewing carefully.
-- Requires SQL Editor owner privileges. This deletes the caller's auth user
-- and their user_budgets record. It cannot be undone.
create or replace function public.delete_my_nightbudget_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare caller uuid;
begin
  caller := (select auth.uid());
  if caller is null then
    raise exception 'Authentication required';
  end if;
  delete from public.user_budgets where user_id = caller;
  delete from auth.users where id = caller;
end;
$$;
revoke all on function public.delete_my_nightbudget_account() from public, anon;
grant execute on function public.delete_my_nightbudget_account() to authenticated;
-- Ensure function owner has necessary auth.users permissions (SQL Editor owner).
-- Review any other dependent tables and cascading delete rules before enabling.
