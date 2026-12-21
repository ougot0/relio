-- Relio — schéma initial. Isolation stricte par entreprise via RLS.
create extension if not exists pgcrypto;

-- ───────────── Types
create type public.member_role as enum ('dirigeant', 'responsable', 'employe');
create type public.task_status as enum ('a_faire', 'en_cours', 'terminee');
create type public.task_priority as enum ('basse', 'normale', 'haute', 'urgente');
create type public.message_kind as enum ('text', 'voice', 'image', 'file');

-- ───────────── Tables
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  avatar_path text,
  created_at timestamptz not null default now()
);

-- Jetons push séparés : jamais lisibles par les collègues
create table public.push_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  token text not null,
  updated_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  logo_path text,
  trades text[] not null check (cardinality(trades) >= 1),
  owner_id uuid not null references auth.users(id),
  -- Abonnement : modifiable uniquement côté serveur (service_role)
  plan text not null default 'essai',
  subscription_status text not null default 'trialing'
    check (subscription_status in ('trialing','active','past_due','canceled','expired')),
  trial_ends_at timestamptz not null default now() + interval '14 days',
  max_members int not null default 10 check (max_members > 0),
  created_at timestamptz not null default now()
);

create table public.memberships (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null default 'employe',
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
create index on public.memberships (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  code text not null unique,
  role public.member_role not null default 'employe' check (role <> 'dirigeant'),
  created_by uuid not null references auth.users(id),
  expires_at timestamptz not null default now() + interval '7 days',
  max_uses int not null default 50 check (max_uses > 0),
  uses int not null default 0,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.join_attempts (
  user_id uuid not null,
  attempted_at timestamptz not null default now()
);
create index on public.join_attempts (user_id, attempted_at);

create table public.channels (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  trade text,
  is_general boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (company_id, name)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  channel_id uuid not null references public.channels(id) on delete cascade,
  author_id uuid not null references auth.users(id) default auth.uid(),
  kind public.message_kind not null default 'text',
  body text not null default '',
  attachment_path text,
  attachment_name text,
  reply_to uuid references public.messages(id) on delete set null,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.messages (channel_id, created_at desc);

create table public.library_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  category text not null,
  title text not null check (length(trim(title)) between 1 and 200),
  content jsonb not null default '{}'::jsonb,
  version int not null default 1,
  created_by uuid not null references auth.users(id) default auth.uid(),
  updated_by uuid references auth.users(id) default auth.uid(),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on public.library_items (company_id, category);

create table public.library_versions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.library_items(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  version int not null,
  title text not null,
  content jsonb not null,
  edited_by uuid references auth.users(id),
  important boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  unique (item_id, version)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  description text not null default '',
  priority public.task_priority not null default 'normale',
  status public.task_status not null default 'a_faire',
  due_at timestamptz,
  assignee_id uuid references auth.users(id),
  attachments jsonb not null default '[]'::jsonb,
  created_by uuid not null references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.tasks (company_id, status);

create table public.task_events (
  id bigint generated always as identity primary key,
  task_id uuid not null references public.tasks(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  actor_id uuid references auth.users(id),
  action text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Transmissions de consignes à l'équipe suivante
create table public.handovers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  author_id uuid not null references auth.users(id) default auth.uid(),
  shift text not null default '',
  body text not null check (length(trim(body)) > 0),
  task_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.handover_reads (
  handover_id uuid not null references public.handovers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (handover_id, user_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  ref_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

-- ───────────── Fonctions d'autorisation (security definer : évitent la récursion RLS)
create or replace function public.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where company_id = cid and user_id = auth.uid());
$$;

create or replace function public.member_role(cid uuid) returns public.member_role
language sql stable security definer set search_path = public as $$
  select role from memberships where company_id = cid and user_id = auth.uid();
$$;

-- Permissions par défaut selon le rôle (miroir de src/lib/permissions.ts)
create or replace function public.default_perm(r public.member_role, perm text) returns boolean
language sql immutable as $$
  select case
    when r = 'dirigeant' then true
    when r = 'responsable' then perm in ('library_edit','library_restore','tasks_manage','channels_manage','messages_pin','handovers_write')
    else perm in ('library_edit','handovers_write')
  end;
$$;

create or replace function public.has_perm(cid uuid, perm text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select case when m.role = 'dirigeant' then true
                 else coalesce((m.permissions ->> perm)::boolean, default_perm(m.role, perm)) end
       from memberships m where m.company_id = cid and m.user_id = auth.uid()),
    false);
$$;

create or replace function public.shares_company(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select other = auth.uid() or exists (
    select 1 from memberships a join memberships b on a.company_id = b.company_id
    where a.user_id = auth.uid() and b.user_id = other);
$$;

-- ───────────── Triggers
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, first_name, last_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'first_name',''), coalesce(new.raw_user_meta_data->>'last_name',''))
  on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Protège les colonnes d'abonnement et de propriété contre les clients
create or replace function public.protect_company() returns trigger
language plpgsql as $$
begin
  if current_user in ('authenticated','anon') then
    if new.plan is distinct from old.plan or new.subscription_status is distinct from old.subscription_status
       or new.trial_ends_at is distinct from old.trial_ends_at or new.max_members is distinct from old.max_members
       or new.owner_id is distinct from old.owner_id then
      raise exception 'Champs d''abonnement non modifiables depuis l''application';
    end if;
  end if;
  return new;
end $$;
create trigger companies_protect before update on public.companies
  for each row execute function public.protect_company();

-- Crée un canal par métier ajouté (sans doublon)
create or replace function public.sync_trade_channels() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text;
  labels jsonb := '{"patissier":"Pâtisserie","cuisinier":"Cuisine","plombier":"Plomberie"}';
begin
  foreach t in array new.trades loop
    insert into channels (company_id, name, trade)
    values (new.id, coalesce(labels->>t, initcap(t)), t)
    on conflict (company_id, name) do nothing;
  end loop;
  return new;
end $$;
create trigger companies_trade_channels after insert or update of trades on public.companies
  for each row execute function public.sync_trade_channels();

-- Empêche de modifier les champs immuables d'un message (seul l'épinglage est modifiable)
create or replace function public.protect_message() returns trigger
language plpgsql as $$
begin
  if new.body is distinct from old.body or new.author_id is distinct from old.author_id
     or new.channel_id is distinct from old.channel_id or new.company_id is distinct from old.company_id
     or new.attachment_path is distinct from old.attachment_path then
    raise exception 'Seul l''épinglage d''un message est modifiable';
  end if;
  return new;
end $$;
create trigger messages_protect before update on public.messages
  for each row execute function public.protect_message();

-- Versionnage automatique des fiches
create or replace function public.library_before_write() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.company_id <> old.company_id then raise exception 'company_id immuable'; end if;
    new.version := old.version + 1;
    new.created_by := old.created_by;
  else
    new.version := 1;
  end if;
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  new.updated_at := now();
  -- Métadonnées de modification transmises au trigger AFTER, non stockées dans la fiche
  perform set_config('relio.important', coalesce(new.content->>'_important', 'false'), true);
  perform set_config('relio.note', coalesce(new.content->>'_note', ''), true);
  new.content := new.content - '_important' - '_note';
  return new;
end $$;
create trigger library_before before insert or update on public.library_items
  for each row execute function public.library_before_write();

create or replace function public.library_after_write() returns trigger
language plpgsql security definer set search_path = public as $$
declare important boolean := coalesce(nullif(current_setting('relio.important', true), '')::boolean, false);
  note text := nullif(current_setting('relio.note', true), '');
begin
  insert into library_versions (item_id, company_id, version, title, content, edited_by, important, note)
  values (new.id, new.company_id, new.version, new.title, new.content, new.updated_by, important, note);
  if tg_op = 'UPDATE' and important then
    insert into notifications (company_id, user_id, kind, title, body, ref_id)
    select new.company_id, m.user_id, 'library', 'Fiche modifiée : ' || new.title,
           coalesce(note, 'Modification importante'), new.id
    from memberships m where m.company_id = new.company_id and m.user_id <> coalesce(new.updated_by, '00000000-0000-0000-0000-000000000000');
  end if;
  return new;
end $$;
create trigger library_after after insert or update on public.library_items
  for each row execute function public.library_after_write();

-- Historique des tâches + notification d'attribution
create or replace function public.task_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare changes jsonb := '{}';
begin
  if tg_op = 'INSERT' then
    insert into task_events (task_id, company_id, actor_id, action, payload)
    values (new.id, new.company_id, auth.uid(), 'created', jsonb_build_object('title', new.title));
  else
    if new.company_id <> old.company_id then raise exception 'company_id immuable'; end if;
    if new.status is distinct from old.status then changes := changes || jsonb_build_object('status', jsonb_build_array(old.status, new.status)); end if;
    if new.assignee_id is distinct from old.assignee_id then changes := changes || jsonb_build_object('assignee_id', jsonb_build_array(old.assignee_id, new.assignee_id)); end if;
    if new.priority is distinct from old.priority then changes := changes || jsonb_build_object('priority', jsonb_build_array(old.priority, new.priority)); end if;
    if new.due_at is distinct from old.due_at then changes := changes || jsonb_build_object('due_at', jsonb_build_array(old.due_at, new.due_at)); end if;
    if new.title is distinct from old.title or new.description is distinct from old.description or new.attachments is distinct from old.attachments then
      changes := changes || jsonb_build_object('content', true); end if;
    if changes <> '{}' then
      insert into task_events (task_id, company_id, actor_id, action, payload)
      values (new.id, new.company_id, auth.uid(), 'updated', changes);
    end if;
  end if;
  if new.assignee_id is not null and new.assignee_id is distinct from auth.uid()
     and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) then
    insert into notifications (company_id, user_id, kind, title, body, ref_id)
    values (new.company_id, new.assignee_id, 'task', 'Nouvelle tâche : ' || new.title, new.description, new.id);
  end if;
  return new;
end $$;
create trigger tasks_audit after insert or update on public.tasks
  for each row execute function public.task_audit();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  if new.assignee_id is distinct from old.assignee_id and new.assignee_id is distinct from auth.uid()
     and not has_perm(new.company_id, 'tasks_manage') then
    raise exception 'Attribution réservée aux responsables';
  end if;
  new.updated_at := now(); return new;
end $$;
create trigger tasks_touch before update on public.tasks for each row execute function public.touch_updated_at();

create or replace function public.handover_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (company_id, user_id, kind, title, body, ref_id)
  select new.company_id, m.user_id, 'handover', 'Nouvelle consigne' || case when new.shift <> '' then ' — ' || new.shift else '' end,
         left(new.body, 140), new.id
  from memberships m where m.company_id = new.company_id and m.user_id <> new.author_id;
  return new;
end $$;
create trigger handovers_notify after insert on public.handovers for each row execute function public.handover_notify();

-- ───────────── RPC
create or replace function public.gen_invite_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := gen_random_bytes(10); s text := ''; i int;
begin
  for i in 0..9 loop s := s || substr(alphabet, (get_byte(b, i) % 32) + 1, 1); end loop;
  return substr(s,1,5) || '-' || substr(s,6,5);
end $$;

create or replace function public.create_company(p_name text, p_trades text[], p_logo_path text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Non authentifié'; end if;
  insert into companies (name, trades, owner_id, logo_path) values (p_name, p_trades, uid, p_logo_path) returning id into cid;
  insert into memberships (company_id, user_id, role) values (cid, uid, 'dirigeant');
  insert into channels (company_id, name, is_general, created_by) values (cid, 'Général', true, uid);
  return cid;
end $$;

create or replace function public.create_invitation(p_company uuid, p_role public.member_role default 'employe',
  p_days int default 7, p_max_uses int default 50)
returns public.invitations language plpgsql security definer set search_path = public as $$
declare inv invitations;
begin
  if member_role(p_company) is distinct from 'dirigeant' then raise exception 'Réservé au dirigeant'; end if;
  if p_role = 'dirigeant' then raise exception 'Rôle non autorisé'; end if;
  insert into invitations (company_id, code, role, created_by, expires_at, max_uses)
  values (p_company, gen_invite_code(), p_role, auth.uid(), now() + make_interval(days => greatest(1, least(p_days, 90))), greatest(1, p_max_uses))
  returning * into inv;
  return inv;
end $$;

create or replace function public.revoke_invitation(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update invitations set revoked_at = now()
  where id = p_id and member_role(company_id) = 'dirigeant' and revoked_at is null;
  if not found then raise exception 'Invitation introuvable'; end if;
end $$;

create or replace function public.subscription_active(c public.companies) returns boolean
language sql stable as $$
  select c.subscription_status = 'active' or (c.subscription_status = 'trialing' and c.trial_ends_at > now());
$$;

create or replace function public.join_company(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv invitations; c companies; uid uuid := auth.uid(); n int;
begin
  if uid is null then raise exception 'Non authentifié'; end if;
  -- Limitation anti-force brute : 10 tentatives / 15 min
  select count(*) into n from join_attempts where user_id = uid and attempted_at > now() - interval '15 minutes';
  if n >= 10 then raise exception 'Trop de tentatives, réessayez plus tard'; end if;
  insert into join_attempts (user_id) values (uid);

  select * into inv from invitations where code = upper(trim(p_code)) for update;
  if not found or inv.revoked_at is not null or inv.expires_at < now() or inv.uses >= inv.max_uses then
    -- Pas d'exception : la tentative doit rester enregistrée (une exception annulerait la transaction)
    return null;
  end if;
  if exists (select 1 from memberships where company_id = inv.company_id and user_id = uid) then
    return inv.company_id;
  end if;
  select * into c from companies where id = inv.company_id;
  if not subscription_active(c) then raise exception 'L''abonnement de l''entreprise est inactif'; end if;
  select count(*) into n from memberships where company_id = c.id;
  if n >= c.max_members then raise exception 'Limite d''employés atteinte pour ce forfait'; end if;
  insert into memberships (company_id, user_id, role) values (c.id, uid, inv.role);
  update invitations set uses = uses + 1 where id = inv.id;
  return c.id;
end $$;

-- Gestion des membres (dirigeant uniquement, jamais sur soi-même / le propriétaire)
create or replace function public.update_member(p_company uuid, p_user uuid, p_role public.member_role, p_permissions jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if member_role(p_company) is distinct from 'dirigeant' then raise exception 'Réservé au dirigeant'; end if;
  if p_user = (select owner_id from companies where id = p_company) then raise exception 'Le propriétaire ne peut pas être modifié'; end if;
  update memberships set role = p_role, permissions = coalesce(p_permissions, '{}')
  where company_id = p_company and user_id = p_user;
end $$;

create or replace function public.remove_member(p_company uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user <> auth.uid() and member_role(p_company) is distinct from 'dirigeant' then raise exception 'Réservé au dirigeant'; end if;
  if p_user = (select owner_id from companies where id = p_company) then raise exception 'Le propriétaire ne peut pas être retiré'; end if;
  delete from memberships where company_id = p_company and user_id = p_user;
end $$;

create or replace function public.restore_library_version(p_version uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare v library_versions;
begin
  select * into v from library_versions where id = p_version;
  if not found then raise exception 'Version introuvable'; end if;
  if not has_perm(v.company_id, 'library_restore') then raise exception 'Restauration non autorisée'; end if;
  update library_items set title = v.title,
    content = v.content || jsonb_build_object('_note', 'Restauration de la version ' || v.version)
  where id = v.item_id;
end $$;

-- Recherche globale (RLS appliquée : security invoker)
create or replace function public.search_all(p_company uuid, q text)
returns table (kind text, id uuid, title text, snippet text, ref text)
language sql stable security invoker set search_path = public as $$
  with p as (select '%' || replace(replace(trim(q), '%', ''), '_', '') || '%' as pat)
  select 'library', li.id, li.title, left(coalesce(li.content->>'text',''), 120), li.category
    from library_items li, p where li.company_id = p_company and (li.title ilike p.pat or li.content::text ilike p.pat)
  union all
  select 'message', m.id, c.name, left(m.body, 120), m.channel_id::text
    from messages m join channels c on c.id = m.channel_id, p where m.company_id = p_company and m.body ilike p.pat
  union all
  select 'task', t.id, t.title, left(t.description, 120), t.status::text
    from tasks t, p where t.company_id = p_company and (t.title ilike p.pat or t.description ilike p.pat)
  limit 60;
$$;

-- ───────────── RLS
alter table public.profiles enable row level security;
alter table public.push_tokens enable row level security;
alter table public.companies enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.join_attempts enable row level security;
alter table public.channels enable row level security;
alter table public.messages enable row level security;
alter table public.library_items enable row level security;
alter table public.library_versions enable row level security;
alter table public.tasks enable row level security;
alter table public.task_events enable row level security;
alter table public.handovers enable row level security;
alter table public.handover_reads enable row level security;
alter table public.notifications enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (shares_company(id));
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy push_tokens_own on public.push_tokens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy companies_read on public.companies for select to authenticated using (is_member(id));
create policy companies_update on public.companies for update to authenticated
  using (member_role(id) = 'dirigeant') with check (member_role(id) = 'dirigeant');

create policy memberships_read on public.memberships for select to authenticated using (is_member(company_id));

create policy invitations_read on public.invitations for select to authenticated using (member_role(company_id) = 'dirigeant');

create policy channels_read on public.channels for select to authenticated using (is_member(company_id));
create policy channels_insert on public.channels for insert to authenticated
  with check (has_perm(company_id, 'channels_manage') and created_by = auth.uid() and not is_general);
create policy channels_delete on public.channels for delete to authenticated
  using (has_perm(company_id, 'channels_manage') and not is_general);

create policy messages_read on public.messages for select to authenticated using (is_member(company_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (author_id = auth.uid() and is_member(company_id) and pinned = false
    and exists (select 1 from channels c where c.id = channel_id and c.company_id = messages.company_id));
create policy messages_pin on public.messages for update to authenticated
  using (has_perm(company_id, 'messages_pin')) with check (has_perm(company_id, 'messages_pin'));
create policy messages_delete on public.messages for delete to authenticated
  using (author_id = auth.uid() or member_role(company_id) = 'dirigeant');

create policy library_read on public.library_items for select to authenticated using (is_member(company_id));
create policy library_insert on public.library_items for insert to authenticated with check (has_perm(company_id, 'library_edit'));
create policy library_update on public.library_items for update to authenticated
  using (has_perm(company_id, 'library_edit')) with check (has_perm(company_id, 'library_edit'));
create policy library_delete on public.library_items for delete to authenticated using (has_perm(company_id, 'library_restore'));

create policy versions_read on public.library_versions for select to authenticated using (is_member(company_id));

create policy tasks_read on public.tasks for select to authenticated using (is_member(company_id));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (is_member(company_id) and created_by = auth.uid()
    and (assignee_id is null or assignee_id = auth.uid() or has_perm(company_id, 'tasks_manage'))
    and (assignee_id is null or exists (select 1 from memberships m where m.company_id = tasks.company_id and m.user_id = assignee_id)));
create policy tasks_update on public.tasks for update to authenticated
  using (is_member(company_id) and (has_perm(company_id, 'tasks_manage') or assignee_id = auth.uid()
    or created_by = auth.uid() or assignee_id is null))
  with check (is_member(company_id)
    and (assignee_id is null or exists (select 1 from memberships m where m.company_id = tasks.company_id and m.user_id = assignee_id)));
create policy tasks_delete on public.tasks for delete to authenticated
  using (has_perm(company_id, 'tasks_manage') or created_by = auth.uid());

create policy task_events_read on public.task_events for select to authenticated using (is_member(company_id));

create policy handovers_read on public.handovers for select to authenticated using (is_member(company_id));
create policy handovers_insert on public.handovers for insert to authenticated
  with check (author_id = auth.uid() and has_perm(company_id, 'handovers_write'));

create policy handover_reads_read on public.handover_reads for select to authenticated using (is_member(company_id));
create policy handover_reads_insert on public.handover_reads for insert to authenticated
  with check (user_id = auth.uid() and is_member(company_id)
    and exists (select 1 from handovers h where h.id = handover_id and h.company_id = handover_reads.company_id));

create policy notifications_read on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Les privilèges de modification des colonnes sensibles passent par les RPC
revoke update on public.memberships from authenticated;
revoke insert, update, delete on public.invitations from authenticated;
revoke all on public.join_attempts from authenticated, anon;
revoke execute on function public.gen_invite_code() from public, anon, authenticated;

-- ───────────── Temps réel
alter publication supabase_realtime add table public.messages, public.library_items, public.tasks,
  public.handovers, public.handover_reads, public.notifications, public.channels;

-- ───────────── Stockage (fichiers privés, dossier racine = company_id ou user_id)
insert into storage.buckets (id, name, public) values ('company-files', 'company-files', false), ('avatars', 'avatars', false)
on conflict do nothing;

create policy company_files_read on storage.objects for select to authenticated
  using (bucket_id = 'company-files' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy company_files_write on storage.objects for insert to authenticated
  with check (bucket_id = 'company-files' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.shares_company(((storage.foldername(name))[1])::uuid));
create policy avatars_write on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
