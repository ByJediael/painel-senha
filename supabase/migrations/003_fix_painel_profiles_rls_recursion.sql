-- Evita recursão infinita no RLS: políticas não podem usar EXISTS em painel_profiles
-- ao avaliar linhas de painel_profiles. Usamos funções SECURITY DEFINER (leem como dono).

create or replace function public.painel_jwt_school_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select school_id from public.painel_profiles where id = auth.uid() limit 1;
$$;

create or replace function public.painel_jwt_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.painel_profiles where id = auth.uid() limit 1;
$$;

revoke all on function public.painel_jwt_school_id() from public;
revoke all on function public.painel_jwt_role() from public;
grant execute on function public.painel_jwt_school_id() to anon;
grant execute on function public.painel_jwt_school_id() to authenticated;
grant execute on function public.painel_jwt_school_id() to service_role;
grant execute on function public.painel_jwt_role() to anon;
grant execute on function public.painel_jwt_role() to authenticated;
grant execute on function public.painel_jwt_role() to service_role;

-- Remover políticas que dependem de EXISTS em painel_profiles
drop policy if exists "Profiles viewable by same school" on public.painel_profiles;
drop policy if exists "Admins can manage painel_profiles" on public.painel_profiles;
drop policy if exists "Admins can manage painel_queues" on public.painel_queues;
drop policy if exists "Admins can manage painel_service_windows" on public.painel_service_windows;
drop policy if exists "Attendants can update painel_tickets" on public.painel_tickets;
drop policy if exists "Attendants can insert painel_calls" on public.painel_calls;

-- painel_profiles

create policy "painel_profiles_select" on public.painel_profiles
  for select using (
    id = auth.uid()
    or (
      school_id = public.painel_jwt_school_id()
      and public.painel_jwt_school_id() is not null
    )
  );

create policy "painel_profiles_insert" on public.painel_profiles
  for insert with check (
    public.painel_jwt_role() = 'admin'
    and school_id = public.painel_jwt_school_id()
  );

create policy "painel_profiles_update" on public.painel_profiles
  for update using (
    id = auth.uid()
    or (
      public.painel_jwt_role() = 'admin'
      and school_id = public.painel_jwt_school_id()
    )
  )
  with check (
    id = auth.uid()
    or (
      public.painel_jwt_role() = 'admin'
      and school_id = public.painel_jwt_school_id()
    )
  );

create policy "painel_profiles_delete" on public.painel_profiles
  for delete using (
    public.painel_jwt_role() = 'admin'
    and school_id = public.painel_jwt_school_id()
  );

-- Filas / guichês (admin)

create policy "painel_queues_admin_manage" on public.painel_queues
  for all using (
    public.painel_jwt_role() = 'admin'
    and school_id = public.painel_jwt_school_id()
  )
  with check (
    public.painel_jwt_role() = 'admin'
    and school_id = public.painel_jwt_school_id()
  );

create policy "painel_service_windows_admin_manage" on public.painel_service_windows
  for all using (
    public.painel_jwt_role() = 'admin'
    and school_id = public.painel_jwt_school_id()
  )
  with check (
    public.painel_jwt_role() = 'admin'
    and school_id = public.painel_jwt_school_id()
  );

-- Atendentes (mesma escola)

create policy "painel_tickets_attendant_update" on public.painel_tickets
  for update using (
    school_id = public.painel_jwt_school_id()
    and public.painel_jwt_school_id() is not null
  );

create policy "painel_calls_attendant_insert" on public.painel_calls
  for insert with check (
    school_id = public.painel_jwt_school_id()
    and public.painel_jwt_school_id() is not null
  );
