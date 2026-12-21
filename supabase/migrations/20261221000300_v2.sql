-- v2 : catégories personnalisées, essai 30 jours, codes d'invitation tolérants.

-- Catégories de bibliothèque créées par l'entreprise
create table public.library_categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 60),
  icon text not null default 'folder-outline',
  created_by uuid not null references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  unique (company_id, label)
);
alter table public.library_categories enable row level security;
create policy library_categories_read on public.library_categories for select to authenticated using (is_member(company_id));
create policy library_categories_insert on public.library_categories for insert to authenticated
  with check (has_perm(company_id, 'library_edit') and created_by = auth.uid());
create policy library_categories_update on public.library_categories for update to authenticated
  using (has_perm(company_id, 'library_edit')) with check (has_perm(company_id, 'library_edit'));
create policy library_categories_delete on public.library_categories for delete to authenticated
  using (has_perm(company_id, 'library_restore')
    and not exists (select 1 from library_items i where i.company_id = library_categories.company_id and i.category = 'c_' || library_categories.id));
grant select, insert, update, delete on public.library_categories to authenticated;
alter publication supabase_realtime add table public.library_categories;

-- Essai gratuit : 30 jours
alter table public.companies alter column trial_ends_at set default now() + interval '30 days';
update public.companies set trial_ends_at = created_at + interval '30 days'
  where subscription_status = 'trialing' and trial_ends_at < created_at + interval '30 days';

-- Codes d'invitation : tirets, espaces et minuscules ignorés
create or replace function public.join_company(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv invitations; c companies; uid uuid := auth.uid(); n int;
  norm text := regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
begin
  if uid is null then raise exception 'Non authentifié'; end if;
  select count(*) into n from join_attempts where user_id = uid and attempted_at > now() - interval '15 minutes';
  if n >= 10 then raise exception 'Trop de tentatives, réessayez plus tard'; end if;
  insert into join_attempts (user_id) values (uid);

  if length(norm) <> 10 then return null; end if;
  select * into inv from invitations where code = substr(norm, 1, 5) || '-' || substr(norm, 6, 5) for update;
  if not found or inv.revoked_at is not null or inv.expires_at < now() or inv.uses >= inv.max_uses then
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
