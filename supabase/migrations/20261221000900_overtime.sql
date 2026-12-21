-- Heures supplémentaires : chacun note les siennes ; le dirigeant (et ops_manage) voit tout,
-- valide, et reçoit chaque 1er du mois le récapitulatif du mois précédent.

create table public.overtime_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  work_date date not null default current_date,
  hours numeric not null check (hours > 0 and hours <= 24),
  note text not null default '' check (length(note) <= 300),
  status text not null default 'a_valider' check (status in ('a_valider','validee','refusee')),
  decided_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.overtime_entries (company_id, work_date desc);

create or replace function public.overtime_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('relio.deleting', true) = 'on' then return new; end if;
  if tg_op = 'INSERT' then
    new.user_id := auth.uid(); new.status := 'a_valider'; new.decided_by := null; new.created_at := now();
  else
    if not has_perm(old.company_id, 'ops_manage') then raise exception 'Non autorisé'; end if;
    new.user_id := old.user_id; new.company_id := old.company_id;
    if new.status is distinct from old.status then new.decided_by := auth.uid(); end if;
  end if;
  return new;
end $$;
create trigger overtime_before before insert or update on public.overtime_entries
  for each row execute function public.overtime_before();

alter table public.overtime_entries enable row level security;
create policy overtime_read on public.overtime_entries for select to authenticated
  using (is_member(company_id) and (user_id = auth.uid() or has_perm(company_id, 'ops_manage')));
create policy overtime_insert on public.overtime_entries for insert to authenticated with check (is_member(company_id));
create policy overtime_update on public.overtime_entries for update to authenticated
  using (has_perm(company_id, 'ops_manage')) with check (has_perm(company_id, 'ops_manage'));
create policy overtime_delete on public.overtime_entries for delete to authenticated
  using (is_member(company_id) and ((user_id = auth.uid() and status = 'a_valider') or has_perm(company_id, 'ops_manage')));
grant select, insert, update, delete on public.overtime_entries to authenticated;
alter publication supabase_realtime add table public.overtime_entries;

-- Récapitulatif mensuel (mois précédent) envoyé aux dirigeants et responsables (push via notifications).
create or replace function private.overtime_monthly_digest(ref date default current_date) returns integer
language plpgsql security definer set search_path = public as $$
declare
  m0 date := date_trunc('month', ref)::date - interval '1 month';
  m1 date := date_trunc('month', ref)::date;
  months text[] := array['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  r record; n integer := 0;
begin
  for r in
    select company_id, sum(hours) total, count(distinct user_id) people
    from overtime_entries where work_date >= m0 and work_date < m1 and status <> 'refusee'
    group by company_id
  loop
    perform private.notify_ops(r.company_id, 'overtime',
      'Heures sup de ' || months[extract(month from m0)::int] || ' ' || extract(year from m0)::int,
      trim_scale(r.total)::text || ' h au total · ' || r.people || ' employé(s). Touchez pour voir le détail.', null);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function private.overtime_monthly_digest(date) from public;

-- Planification : le 1er de chaque mois à 7 h UTC (8 h ou 9 h à Paris), si pg_cron est disponible.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('relio-overtime-monthly', '0 7 1 * *', 'select private.overtime_monthly_digest()');
  end if;
end $$;
