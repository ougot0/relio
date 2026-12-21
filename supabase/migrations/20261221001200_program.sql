-- Programme : ce qu'il y a à faire tel jour (texte libre), avec les membres cités.
create table public.program_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  day date not null,
  text text not null check (length(trim(text)) between 1 and 300),
  assignees uuid[] not null default '{}',
  done boolean not null default false,
  done_by uuid references auth.users(id) on delete set null,
  done_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.program_items (company_id, day);

create or replace function public.program_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('relio.deleting', true) = 'on' then return new; end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now();
  else
    new.company_id := old.company_id; new.created_by := old.created_by; new.created_at := old.created_at;
  end if;
  new.assignees := coalesce((select array_agg(distinct a) from unnest(new.assignees) a
    where exists (select 1 from memberships m where m.company_id = new.company_id and m.user_id = a)), '{}');
  if new.done and (tg_op = 'INSERT' or not old.done) then new.done_by := auth.uid(); new.done_at := now(); end if;
  if not new.done then new.done_by := null; new.done_at := null; end if;
  return new;
end $$;
create trigger program_before before insert or update on public.program_items
  for each row execute function public.program_before();

create or replace function public.program_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (company_id, user_id, kind, title, body, ref_id)
  select new.company_id, a, 'program',
    'Programme du ' || to_char(new.day, 'DD/MM'), new.text, new.id
  from unnest(new.assignees) a
  where a is distinct from auth.uid() and (tg_op = 'INSERT' or not (a = any(old.assignees)));
  return new;
end $$;
create trigger program_after after insert or update on public.program_items
  for each row when (current_setting('relio.deleting', true) is distinct from 'on')
  execute function public.program_after();

alter table public.program_items enable row level security;
create policy program_read on public.program_items for select to authenticated using (is_member(company_id));
create policy program_insert on public.program_items for insert to authenticated with check (is_member(company_id));
create policy program_update on public.program_items for update to authenticated using (is_member(company_id)) with check (is_member(company_id));
create policy program_delete on public.program_items for delete to authenticated
  using (is_member(company_id) and (created_by = auth.uid() or has_perm(company_id, 'ops_manage')));
grant select, insert, update, delete on public.program_items to authenticated;
alter publication supabase_realtime add table public.program_items;
