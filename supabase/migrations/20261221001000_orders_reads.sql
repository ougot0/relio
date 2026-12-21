-- Commandes clients (gâteaux, traiteur, interventions…) avec signature, et lectures obligatoires.

-- ── Commandes clients
create table public.customer_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  client_name text not null check (length(trim(client_name)) between 1 and 120),
  client_phone text not null default '' check (length(client_phone) <= 30),
  address text not null default '' check (length(address) <= 300),
  due_at timestamptz not null,
  lines jsonb not null default '[]'::jsonb check (jsonb_typeof(lines) = 'array' and pg_column_size(lines) < 20000),
  total numeric check (total is null or total >= 0),
  deposit numeric check (deposit is null or deposit >= 0),
  note text not null default '' check (length(note) <= 1000),
  status text not null default 'a_preparer' check (status in ('a_preparer','prete','livree','annulee')),
  assigned_to uuid references auth.users(id) on delete set null,
  signature text check (signature is null or length(signature) <= 60000),
  signed_by text not null default '' check (length(signed_by) <= 120),
  signed_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.customer_orders (company_id, due_at);

create or replace function public.customer_order_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('relio.deleting', true) = 'on' then return new; end if;
  if new.assigned_to is not null and not exists (select 1 from memberships where company_id = new.company_id and user_id = new.assigned_to) then
    raise exception 'Responsable inconnu';
  end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now();
  else
    new.company_id := old.company_id; new.created_by := old.created_by; new.created_at := old.created_at;
  end if;
  if new.signature is not null and (tg_op = 'INSERT' or new.signature is distinct from old.signature) then new.signed_at := now(); end if;
  if new.signature is null then new.signed_at := null; end if;
  new.updated_at := now();
  return new;
end $$;
create trigger customer_order_before before insert or update on public.customer_orders
  for each row execute function public.customer_order_before();

create or replace function public.customer_order_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.assigned_to is not null and new.assigned_to is distinct from auth.uid()
     and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to) then
    insert into notifications (company_id, user_id, kind, title, body, ref_id)
    values (new.company_id, new.assigned_to, 'order', 'Commande client : ' || new.client_name,
      'Pour le ' || to_char(new.due_at at time zone 'Europe/Paris', 'DD/MM à HH24"h"MI'), new.id);
  end if;
  return new;
end $$;
create trigger customer_order_after after insert or update on public.customer_orders
  for each row when (current_setting('relio.deleting', true) is distinct from 'on')
  execute function public.customer_order_after();

alter table public.customer_orders enable row level security;
create policy orders_read on public.customer_orders for select to authenticated using (is_member(company_id));
create policy orders_insert on public.customer_orders for insert to authenticated with check (is_member(company_id));
create policy orders_update on public.customer_orders for update to authenticated using (is_member(company_id)) with check (is_member(company_id));
create policy orders_delete on public.customer_orders for delete to authenticated
  using (is_member(company_id) and (created_by = auth.uid() or has_perm(company_id, 'ops_manage')));
grant select, insert, update, delete on public.customer_orders to authenticated;
alter publication supabase_realtime add table public.customer_orders;

-- Rappel chaque soir : les commandes du lendemain (heure de Paris).
create or replace function private.orders_reminder(ref date default (now() at time zone 'Europe/Paris')::date) returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  for r in
    select company_id, count(*) cnt from customer_orders
    where (due_at at time zone 'Europe/Paris')::date = ref + 1 and status in ('a_preparer','prete')
    group by company_id
  loop
    perform private.notify_ops(r.company_id, 'order', 'Demain : ' || r.cnt || ' commande(s) client',
      'Touchez pour voir ce qu''il faut préparer.', null);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function private.orders_reminder(date) from public;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('relio-orders-reminder', '0 16 * * *', 'select private.orders_reminder()');
  end if;
end $$;

-- ── Lectures obligatoires (« lu et compris »)
create table public.mandatory_reads (
  item_id uuid primary key references public.library_items(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.library_acks (
  item_id uuid not null references public.library_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  version int not null default 1,
  acked_at timestamptz not null default now(),
  primary key (item_id, user_id)
);

create or replace function public.mandatory_read_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select company_id into new.company_id from library_items where id = new.item_id;
  if new.company_id is null then raise exception 'Fiche inconnue'; end if;
  new.created_by := auth.uid(); new.created_at := now();
  return new;
end $$;
create trigger mandatory_read_before before insert on public.mandatory_reads
  for each row execute function public.mandatory_read_before();

create or replace function public.mandatory_read_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (company_id, user_id, kind, title, body, ref_id)
  select new.company_id, m.user_id, 'library', 'Lecture obligatoire : ' || i.title, 'Lisez la fiche puis confirmez « Lu et compris ».', new.item_id
  from memberships m join library_items i on i.id = new.item_id
  where m.company_id = new.company_id and m.user_id is distinct from auth.uid();
  return new;
end $$;
create trigger mandatory_read_after after insert on public.mandatory_reads
  for each row execute function public.mandatory_read_after();

create or replace function public.library_ack_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  select company_id, version into new.company_id, new.version from library_items where id = new.item_id;
  if new.company_id is null then raise exception 'Fiche inconnue'; end if;
  new.acked_at := now();
  return new;
end $$;
create trigger library_ack_before before insert or update on public.library_acks
  for each row when (current_setting('relio.deleting', true) is distinct from 'on')
  execute function public.library_ack_before();

alter table public.mandatory_reads enable row level security;
create policy mreads_read on public.mandatory_reads for select to authenticated using (is_member(company_id));
create policy mreads_insert on public.mandatory_reads for insert to authenticated with check (has_perm(company_id, 'ops_manage'));
create policy mreads_delete on public.mandatory_reads for delete to authenticated using (has_perm(company_id, 'ops_manage'));
grant select, insert, delete on public.mandatory_reads to authenticated;

alter table public.library_acks enable row level security;
create policy acks_read on public.library_acks for select to authenticated
  using (is_member(company_id) and (user_id = auth.uid() or has_perm(company_id, 'ops_manage')));
create policy acks_insert on public.library_acks for insert to authenticated with check (is_member(company_id) and user_id = auth.uid());
create policy acks_update on public.library_acks for update to authenticated
  using (user_id = auth.uid()) with check (is_member(company_id) and user_id = auth.uid());
grant select, insert, update on public.library_acks to authenticated;

alter publication supabase_realtime add table public.mandatory_reads, public.library_acks;
