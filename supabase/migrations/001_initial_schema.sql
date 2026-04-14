-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Schools table (multi-tenant)
create table public.painel_schools (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  logo_url text,
  panel_message text default 'Bem-vindo! Retire sua senha e aguarde ser chamado.',
  created_at timestamptz not null default now()
);

-- Queues (tipos de atendimento)
create table public.painel_queues (
  id uuid primary key default uuid_generate_v4(),
  school_id uuid not null references public.painel_schools(id) on delete cascade,
  name text not null,
  prefix char(1) not null,
  description text,
  is_active boolean not null default true,
  priority_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Service windows (guichês)
create table public.painel_service_windows (
  id uuid primary key default uuid_generate_v4(),
  school_id uuid not null references public.painel_schools(id) on delete cascade,
  name text not null,
  number int not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(school_id, number)
);

-- Tickets (senhas)
create table public.painel_tickets (
  id uuid primary key default uuid_generate_v4(),
  school_id uuid not null references public.painel_schools(id) on delete cascade,
  queue_id uuid not null references public.painel_queues(id) on delete cascade,
  number int not null,
  ticket_code text not null,
  type text not null default 'normal' check (type in ('normal', 'priority')),
  status text not null default 'waiting' check (status in ('waiting', 'called', 'attending', 'done', 'skipped')),
  called_at timestamptz,
  attended_at timestamptz,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_painel_tickets_school_status on public.painel_tickets(school_id, status, created_at);
create index idx_painel_tickets_queue_status on public.painel_tickets(queue_id, status, created_at);

-- Calls (histórico de chamadas)
create table public.painel_calls (
  id uuid primary key default uuid_generate_v4(),
  school_id uuid not null references public.painel_schools(id) on delete cascade,
  ticket_id uuid not null references public.painel_tickets(id) on delete cascade,
  service_window_id uuid not null references public.painel_service_windows(id),
  attendant_id uuid,
  called_at timestamptz not null default now()
);

create index idx_painel_calls_school on public.painel_calls(school_id, called_at desc);

-- Profiles (extends auth.users)
create table public.painel_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid not null references public.painel_schools(id) on delete cascade,
  full_name text not null,
  role text not null default 'attendant' check (role in ('admin', 'attendant')),
  service_window_id uuid references public.painel_service_windows(id),
  created_at timestamptz not null default now()
);

-- Function to get next ticket number for a queue
create or replace function public.get_next_ticket_number(p_queue_id uuid)
returns int
language plpgsql
security definer
as $$
declare
  v_last_number int;
begin
  select coalesce(max(number), 0)
  into v_last_number
  from public.painel_tickets
  where queue_id = p_queue_id
    and created_at::date = current_date;

  return v_last_number + 1;
end;
$$;

-- Enable Row Level Security
alter table public.painel_schools enable row level security;
alter table public.painel_queues enable row level security;
alter table public.painel_service_windows enable row level security;
alter table public.painel_tickets enable row level security;
alter table public.painel_calls enable row level security;
alter table public.painel_profiles enable row level security;

-- RLS Policies: public read for totem and panel
create policy "Public can read painel_queues" on public.painel_queues
  for select using (true);

create policy "Public can read painel_service_windows" on public.painel_service_windows
  for select using (true);

create policy "Public can read painel_tickets" on public.painel_tickets
  for select using (true);

create policy "Public can insert painel_tickets" on public.painel_tickets
  for insert with check (true);

create policy "Public can read painel_calls" on public.painel_calls
  for select using (true);

create policy "Public can read painel_schools" on public.painel_schools
  for select using (true);

-- Authenticated users manage their school's data
create policy "Attendants can update painel_tickets" on public.painel_tickets
  for update using (
    exists (
      select 1 from public.painel_profiles p
      where p.id = auth.uid()
        and p.school_id = painel_tickets.school_id
    )
  );

create policy "Attendants can insert painel_calls" on public.painel_calls
  for insert with check (
    exists (
      select 1 from public.painel_profiles p
      where p.id = auth.uid()
        and p.school_id = painel_calls.school_id
    )
  );

create policy "Profiles viewable by same school" on public.painel_profiles
  for select using (
    auth.uid() = id or
    exists (
      select 1 from public.painel_profiles p
      where p.id = auth.uid()
        and p.school_id = painel_profiles.school_id
    )
  );

create policy "Admins can manage painel_queues" on public.painel_queues
  for all using (
    exists (
      select 1 from public.painel_profiles p
      where p.id = auth.uid()
        and p.school_id = painel_queues.school_id
        and p.role = 'admin'
    )
  );

create policy "Admins can manage painel_service_windows" on public.painel_service_windows
  for all using (
    exists (
      select 1 from public.painel_profiles p
      where p.id = auth.uid()
        and p.school_id = painel_service_windows.school_id
        and p.role = 'admin'
    )
  );

create policy "Admins can manage painel_profiles" on public.painel_profiles
  for all using (
    auth.uid() = id or
    exists (
      select 1 from public.painel_profiles p
      where p.id = auth.uid()
        and p.school_id = painel_profiles.school_id
        and p.role = 'admin'
    )
  );

-- Enable realtime for live panel updates
alter publication supabase_realtime add table public.painel_calls;
alter publication supabase_realtime add table public.painel_tickets;

-- Seed: default school
insert into public.painel_schools (name, slug, panel_message)
values (
  'Escola Demo',
  'demo',
  'Bem-vindo à Secretaria! Retire sua senha e aguarde ser chamado.'
);

-- Seed: default queues
insert into public.painel_queues (school_id, name, prefix, description, priority_order)
select id, 'Matrícula', 'M', 'Matrícula e rematrícula de alunos', 1
from public.painel_schools where slug = 'demo';

insert into public.painel_queues (school_id, name, prefix, description, priority_order)
select id, 'Documentos', 'D', 'Entrega e retirada de documentos', 2
from public.painel_schools where slug = 'demo';

insert into public.painel_queues (school_id, name, prefix, description, priority_order)
select id, 'Informações', 'I', 'Dúvidas e informações gerais', 3
from public.painel_schools where slug = 'demo';

-- Seed: default service windows
insert into public.painel_service_windows (school_id, name, number)
select id, 'Guichê 1', 1 from public.painel_schools where slug = 'demo';

insert into public.painel_service_windows (school_id, name, number)
select id, 'Guichê 2', 2 from public.painel_schools where slug = 'demo';

insert into public.painel_service_windows (school_id, name, number)
select id, 'Guichê 3', 3 from public.painel_schools where slug = 'demo';
