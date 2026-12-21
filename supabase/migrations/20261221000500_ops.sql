-- Module Opérations : HACCP (températures), check-lists récurrentes, traçabilité DLC, planning.
-- Toutes les tables : company_id + RLS via is_member() / has_perm().

-- Nouvelle permission : configurer les opérations (équipements, check-lists, planning).
create or replace function public.default_perm(r public.member_role, perm text) returns boolean
language sql immutable as $$
  select case
    when r = 'dirigeant' then true
    when r = 'responsable' then perm in ('library_edit','library_restore','tasks_manage','channels_manage','messages_pin','handovers_write','ops_manage')
    else perm in ('library_edit','handovers_write')
  end;
$$;

-- Notifie les membres qui gèrent les opérations (sauf l'auteur).
create or replace function private.notify_ops(cid uuid, k text, t text, b text, ref uuid)
returns void language sql security definer set search_path = public as $$
  insert into notifications (company_id, user_id, kind, title, body, ref_id)
  select cid, m.user_id, k, t, b, ref from memberships m
  where m.company_id = cid and m.user_id is distinct from auth.uid()
    and (m.role = 'dirigeant' or coalesce((m.permissions->>'ops_manage')::boolean, default_perm(m.role, 'ops_manage')));
$$;

-- ── Températures
create table public.equipments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  kind text not null default 'froid' check (kind in ('froid','congelation','chaud')),
  min_temp numeric,
  max_temp numeric,
  created_at timestamptz not null default now(),
  check (min_temp is null or max_temp is null or min_temp <= max_temp)
);
create table public.temperature_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  equipment_id uuid not null references public.equipments(id) on delete cascade,
  value numeric not null check (value between -60 and 300),
  ok boolean not null default true,
  note text not null default '' check (length(note) <= 500),
  author_id uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.temperature_logs (company_id, created_at desc);

create or replace function public.temperature_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare e equipments;
begin
  select * into e from equipments where id = new.equipment_id;
  if e.company_id is distinct from new.company_id then raise exception 'Équipement inconnu'; end if;
  new.author_id := auth.uid();
  new.created_at := now();
  new.ok := (e.min_temp is null or new.value >= e.min_temp) and (e.max_temp is null or new.value <= e.max_temp);
  return new;
end $$;
create trigger temperature_before before insert on public.temperature_logs
  for each row execute function public.temperature_before();

create or replace function public.temperature_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.ok then
    perform private.notify_ops(new.company_id, 'temperature',
      'Température hors limites : ' || (select name from equipments where id = new.equipment_id),
      new.value || ' °C' || case when new.note <> '' then ' — ' || new.note else '' end, new.id);
  end if;
  return new;
end $$;
create trigger temperature_after after insert on public.temperature_logs
  for each row execute function public.temperature_after();

-- ── Check-lists récurrentes (ouverture, fermeture, plan de nettoyage…)
create table public.checklists (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 80),
  frequency text not null default 'quotidienne' check (frequency in ('quotidienne','hebdomadaire','mensuelle')),
  items text[] not null check (cardinality(items) between 1 and 60),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.checklist_checks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  checklist_id uuid not null references public.checklists(id) on delete cascade,
  period date not null,
  item int not null check (item >= 0),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (checklist_id, period, item)
);
create index on public.checklist_checks (company_id, period);

create or replace function public.checklist_check_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare cl checklists;
begin
  select * into cl from checklists where id = new.checklist_id;
  if cl.company_id is distinct from new.company_id then raise exception 'Check-list inconnue'; end if;
  if new.item >= cardinality(cl.items) then raise exception 'Élément inconnu'; end if;
  new.user_id := auth.uid();
  new.created_at := now();
  return new;
end $$;
create trigger checklist_check_before before insert on public.checklist_checks
  for each row execute function public.checklist_check_before();

-- ── Traçabilité / DLC
create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  lot text not null default '' check (length(lot) <= 60),
  quantity text not null default '' check (length(quantity) <= 40),
  origin text not null default '' check (length(origin) <= 80),
  made_on date not null default current_date,
  dlc date not null,
  status text not null default 'en_cours' check (status in ('en_cours','consomme','jete')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.products (company_id, status, dlc);

-- ── Planning des équipes
create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  label text not null default '' check (length(label) <= 60),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and ends_at - starts_at <= interval '24 hours')
);
create index on public.shifts (company_id, starts_at);
create index on public.shifts (user_id, starts_at);

create or replace function public.shift_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from memberships where company_id = new.company_id and user_id = new.user_id) then
    raise exception 'Membre inconnu';
  end if;
  return new;
end $$;
create trigger shift_before before insert or update on public.shifts for each row
  when (current_setting('relio.deleting', true) is distinct from 'on') execute function public.shift_before();

create or replace function public.shift_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is distinct from auth.uid() then
    insert into notifications (company_id, user_id, kind, title, body, ref_id)
    values (new.company_id, new.user_id, 'shift', 'Planning : nouveau créneau',
      to_char(new.starts_at at time zone 'Europe/Paris', 'DD/MM HH24:MI') || ' – ' ||
      to_char(new.ends_at at time zone 'Europe/Paris', 'HH24:MI') ||
      case when new.label <> '' then ' · ' || new.label else '' end, new.id);
  end if;
  return new;
end $$;
create trigger shift_notify after insert on public.shifts
  for each row execute function public.shift_notify();

-- Jeton personnel pour l'abonnement calendrier (Apple Calendrier, Google Agenda).
create table public.calendar_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

-- ── RLS
alter table public.equipments enable row level security;
alter table public.temperature_logs enable row level security;
alter table public.checklists enable row level security;
alter table public.checklist_checks enable row level security;
alter table public.products enable row level security;
alter table public.shifts enable row level security;
alter table public.calendar_tokens enable row level security;

create policy equipments_read on public.equipments for select to authenticated using (is_member(company_id));
create policy equipments_write on public.equipments for all to authenticated
  using (has_perm(company_id, 'ops_manage')) with check (has_perm(company_id, 'ops_manage'));

create policy temp_read on public.temperature_logs for select to authenticated using (is_member(company_id));
create policy temp_insert on public.temperature_logs for insert to authenticated with check (is_member(company_id));
create policy temp_delete on public.temperature_logs for delete to authenticated using (has_perm(company_id, 'ops_manage'));

create policy checklists_read on public.checklists for select to authenticated using (is_member(company_id));
create policy checklists_write on public.checklists for all to authenticated
  using (has_perm(company_id, 'ops_manage')) with check (has_perm(company_id, 'ops_manage'));

create policy checks_read on public.checklist_checks for select to authenticated using (is_member(company_id));
create policy checks_insert on public.checklist_checks for insert to authenticated with check (is_member(company_id));
create policy checks_delete on public.checklist_checks for delete to authenticated
  using (is_member(company_id) and (user_id = auth.uid() or has_perm(company_id, 'ops_manage')));

create policy products_read on public.products for select to authenticated using (is_member(company_id));
create policy products_insert on public.products for insert to authenticated with check (is_member(company_id));
create policy products_update on public.products for update to authenticated
  using (is_member(company_id)) with check (is_member(company_id));
create policy products_delete on public.products for delete to authenticated using (has_perm(company_id, 'ops_manage'));

create policy shifts_read on public.shifts for select to authenticated using (is_member(company_id));
create policy shifts_write on public.shifts for all to authenticated
  using (has_perm(company_id, 'ops_manage')) with check (has_perm(company_id, 'ops_manage'));

create policy calendar_own on public.calendar_tokens for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.equipments, public.temperature_logs, public.checklists,
  public.checklist_checks, public.products, public.shifts, public.calendar_tokens to authenticated;

alter publication supabase_realtime add table public.equipments, public.temperature_logs, public.checklists,
  public.checklist_checks, public.products, public.shifts;
