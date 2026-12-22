-- Modération (règle App Store 1.2) : signaler un message, bloquer un membre.

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  message_id uuid references public.messages(id) on delete set null,
  reported_user uuid references auth.users(id) on delete set null,
  reporter_id uuid references auth.users(id) on delete set null default auth.uid(),
  reason text not null default '' check (length(reason) <= 500),
  excerpt text not null default '',
  status text not null default 'ouvert' check (status in ('ouvert','traite')),
  handled_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.content_reports (company_id, status, created_at desc);
alter table public.content_reports enable row level security;

create or replace function public.is_moderator(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(member_role(cid) in ('dirigeant','responsable'), false);
$$;
revoke execute on function public.is_moderator(uuid) from public, anon;
grant execute on function public.is_moderator(uuid) to authenticated;

create policy reports_insert on public.content_reports for insert to authenticated
  with check (reporter_id = auth.uid() and is_member(company_id) and status = 'ouvert'
    and exists (select 1 from messages m where m.id = message_id and m.company_id = content_reports.company_id));
create policy reports_read on public.content_reports for select to authenticated
  using (reporter_id = auth.uid() or is_moderator(company_id));
create policy reports_update on public.content_reports for update to authenticated
  using (is_moderator(company_id)) with check (is_moderator(company_id));

create or replace function private.report_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare m messages;
begin
  if tg_op = 'INSERT' then
    select * into m from messages where id = new.message_id;
    new.reported_user := m.author_id;
    new.excerpt := left(coalesce(nullif(m.body, ''), m.attachment_name, 'Pièce jointe'), 300);
    new.status := 'ouvert';
    new.handled_by := null;
  else
    -- Seuls le statut et le traitant changent (les liens peuvent seulement passer à null : suppressions).
    new.company_id := old.company_id; new.reason := old.reason; new.excerpt := old.excerpt; new.created_at := old.created_at;
    if new.message_id is not null then new.message_id := old.message_id; end if;
    if new.reported_user is not null then new.reported_user := old.reported_user; end if;
    if new.reporter_id is not null then new.reporter_id := old.reporter_id; end if;
    if new.status is distinct from old.status and auth.uid() is not null then new.handled_by := auth.uid();
    elsif new.handled_by is not null then new.handled_by := old.handled_by; end if;
  end if;
  return new;
end $$;
create trigger content_reports_before before insert or update on public.content_reports
  for each row execute function private.report_before();

create or replace function private.report_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (company_id, user_id, kind, title, body, ref_id)
  select new.company_id, mb.user_id, 'report', 'Message signalé', left(new.excerpt, 140), new.id
  from memberships mb
  where mb.company_id = new.company_id and mb.role in ('dirigeant','responsable') and mb.user_id is distinct from auth.uid();
  return new;
end $$;
create trigger content_reports_notify after insert on public.content_reports
  for each row execute function private.report_notify();

-- Blocage : les messages d'un membre bloqué disparaissent pour celui qui bloque.
create table public.user_blocks (
  company_id uuid not null references public.companies(id) on delete cascade,
  blocker_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (company_id, blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;
create policy blocks_own_read on public.user_blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_own_insert on public.user_blocks for insert to authenticated
  with check (blocker_id = auth.uid() and is_member(company_id)
    and exists (select 1 from memberships m where m.company_id = user_blocks.company_id and m.user_id = blocked_id));
create policy blocks_own_delete on public.user_blocks for delete to authenticated using (blocker_id = auth.uid());

drop policy messages_read on public.messages;
create policy messages_read on public.messages for select to authenticated using (
  is_member(company_id)
  and not exists (select 1 from user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = messages.author_id and b.company_id = messages.company_id)
);

-- Le dirigeant et les responsables peuvent supprimer un message signalé.
drop policy messages_delete on public.messages;
create policy messages_delete on public.messages for delete to authenticated
  using (author_id = auth.uid() or is_moderator(company_id));

grant select, insert, update on public.content_reports to authenticated;
grant select, insert, delete on public.user_blocks to authenticated;
revoke execute on function private.report_before(), private.report_notify() from public, anon, authenticated;
