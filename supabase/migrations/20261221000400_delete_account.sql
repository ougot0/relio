-- Suppression de compte depuis l'app (exigence Apple 5.1.1(v)).
-- Les contenus écrits dans d'autres entreprises restent, sans auteur.
do $$
declare r record;
begin
  for r in
    select c.conname, c.conrelid::regclass as tbl, a.attname as col
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.confrelid = 'auth.users'::regclass
      and c.connamespace = 'public'::regnamespace and c.confdeltype = 'a'
      and not (c.conrelid = 'public.companies'::regclass)
  loop
    execute format('alter table %s alter column %I drop not null', r.tbl, r.col);
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I foreign key (%I) references auth.users(id) on delete set null', r.tbl, r.conname, r.col);
  end loop;
end $$;

-- Pendant une suppression de compte, la mise à NULL des auteurs ne doit ni versionner ni être bloquée.
drop trigger messages_protect on public.messages;
create trigger messages_protect before update on public.messages for each row
  when (current_setting('relio.deleting', true) is distinct from 'on') execute function public.protect_message();
drop trigger library_before on public.library_items;
create trigger library_before before insert or update on public.library_items for each row
  when (current_setting('relio.deleting', true) is distinct from 'on') execute function public.library_before_write();
drop trigger library_after on public.library_items;
create trigger library_after after insert or update on public.library_items for each row
  when (current_setting('relio.deleting', true) is distinct from 'on') execute function public.library_after_write();
drop trigger tasks_audit on public.tasks;
create trigger tasks_audit after insert or update on public.tasks for each row
  when (current_setting('relio.deleting', true) is distinct from 'on') execute function public.task_audit();
drop trigger tasks_touch on public.tasks;
create trigger tasks_touch before update on public.tasks for each row
  when (current_setting('relio.deleting', true) is distinct from 'on') execute function public.touch_updated_at();

create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Non connecté'; end if;
  -- Les entreprises dont il est propriétaire sont supprimées avec toutes leurs données.
  perform set_config('relio.deleting', 'on', true);
  delete from public.companies where owner_id = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
