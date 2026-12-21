-- Notifications push : triggers pg_net -> fonction Edge `notify` (remplace les Database Webhooks manuels).
-- Le secret partagé est généré dans la base et ne sort jamais du serveur.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
  end if;
end $$;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.settings (key text primary key, value text not null);
insert into private.settings values ('notify_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (key) do nothing;
insert into private.settings values ('notify_url', 'https://gvfmafzxrdugmsffaofe.supabase.co/functions/v1/notify')
  on conflict (key) do nothing;

-- Vérification du secret par la fonction Edge (service_role uniquement)
create or replace function public.notify_secret_ok(p text) returns boolean
language sql security definer set search_path = '' stable as $$
  select exists (select 1 from private.settings where key = 'notify_secret' and value = p)
$$;
revoke execute on function public.notify_secret_ok(text) from public, anon, authenticated;
grant execute on function public.notify_secret_ok(text) to service_role;

create or replace function private.push_dispatch() returns trigger
language plpgsql security definer set search_path = '' as $$
declare url text; secret text;
begin
  if to_regproc('net.http_post') is null then return null; end if;
  select value into url from private.settings where key = 'notify_url';
  select value into secret from private.settings where key = 'notify_secret';
  perform net.http_post(
    url := url,
    body := jsonb_build_object('table', tg_table_name, 'record', to_jsonb(new)),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', secret)
  );
  return null;
end $$;

drop trigger if exists push_messages on public.messages;
create trigger push_messages after insert on public.messages for each row execute function private.push_dispatch();
drop trigger if exists push_notifications on public.notifications;
create trigger push_notifications after insert on public.notifications for each row execute function private.push_dispatch();
