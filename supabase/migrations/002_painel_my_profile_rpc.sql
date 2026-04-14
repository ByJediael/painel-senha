-- Leitura do próprio perfil sem depender de RLS em painel_profiles (evita auth.uid() nulo no PostgREST)
create or replace function public.painel_my_profile()
returns setof public.painel_profiles
language sql
stable
security definer
set search_path = public
as $$
  select * from public.painel_profiles where id = auth.uid();
$$;

revoke all on function public.painel_my_profile() from public;
grant execute on function public.painel_my_profile() to anon;
grant execute on function public.painel_my_profile() to authenticated;
grant execute on function public.painel_my_profile() to service_role;
