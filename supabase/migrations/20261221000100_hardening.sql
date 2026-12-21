-- Durcissement (analyseur de sécurité Supabase)
alter function public.touch_updated_at() set search_path = public;
alter function public.subscription_active(public.companies) set search_path = public;
alter function public.default_perm(public.member_role, text) set search_path = public;
alter function public.protect_company() set search_path = public;
alter function public.protect_message() set search_path = public;
alter function public.library_before_write() set search_path = public;

-- Rien n'est exécutable sans connexion
revoke execute on all functions in schema public from public, anon;
-- Fonctions de trigger : jamais appelables via l'API
revoke execute on function public.handle_new_user(), public.handover_notify(), public.library_after_write(),
  public.sync_trade_channels(), public.task_audit(), public.touch_updated_at(), public.protect_company(),
  public.protect_message(), public.library_before_write() from authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;

-- join_attempts : accessible uniquement via join_company()
create policy join_attempts_none on public.join_attempts for select to authenticated using (false);
