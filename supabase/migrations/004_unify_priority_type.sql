-- Unifica "elderly" dentro de "priority" (Lei 10.048/2000)
-- Idosos já são legalmente prioritários, não precisam de categoria separada.

-- 1. Converte tickets existentes
update public.painel_tickets set type = 'priority' where type = 'elderly';

-- 2. Remove a constraint antiga e recria apenas com ('normal', 'priority')
alter table public.painel_tickets drop constraint if exists painel_tickets_type_check;
alter table public.painel_tickets
  add constraint painel_tickets_type_check check (type in ('normal', 'priority'));
