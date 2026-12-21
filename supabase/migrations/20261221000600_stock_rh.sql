-- Stock & commandes (articles, mouvements, fournisseurs, bons de commande) + RH (pointage, congés).
-- Toutes les tables : company_id + RLS via is_member() / has_perm(). Configuration = permission ops_manage.

-- ── Fournisseurs
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  contact text not null default '' check (length(contact) <= 80),
  phone text not null default '' check (length(phone) <= 30),
  email text not null default '' check (length(email) <= 120),
  notes text not null default '' check (length(notes) <= 500),
  created_at timestamptz not null default now()
);

-- ── Articles en stock
create table public.stock_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  category text not null default '' check (length(category) <= 40),
  unit text not null default 'kg' check (unit in ('kg','g','L','cl','ml','pièce','carton','bouteille','sachet','boîte')),
  quantity numeric not null default 0 check (quantity >= 0 and quantity < 1e9),
  min_quantity numeric not null default 0 check (min_quantity >= 0),
  par_quantity numeric check (par_quantity is null or par_quantity >= 0),
  price numeric check (price is null or price >= 0),
  supplier_id uuid references public.suppliers(id) on delete set null,
  location text not null default '' check (length(location) <= 60),
  barcode text not null default '' check (length(barcode) <= 40),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on public.stock_items (company_id, name);

-- ── Mouvements (entrée, sortie, perte, inventaire) : la quantité de l'article suit automatiquement.
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  item_id uuid not null references public.stock_items(id) on delete cascade,
  kind text not null check (kind in ('entree','sortie','perte','inventaire')),
  quantity numeric not null check (quantity >= 0 and quantity < 1e9),
  before numeric not null default 0,
  after numeric not null default 0,
  note text not null default '' check (length(note) <= 300),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.stock_movements (item_id, created_at desc);
create index on public.stock_movements (company_id, created_at desc);

create or replace function public.stock_movement_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare i stock_items;
begin
  select * into i from stock_items where id = new.item_id for update;
  if i.company_id is distinct from new.company_id then raise exception 'Article inconnu'; end if;
  new.user_id := auth.uid();
  new.created_at := now();
  new.before := i.quantity;
  new.after := case new.kind
    when 'entree' then i.quantity + new.quantity
    when 'inventaire' then new.quantity
    else greatest(i.quantity - new.quantity, 0) end;
  update stock_items set quantity = new.after, updated_at = now() where id = i.id;
  if new.after <= i.min_quantity and i.quantity > i.min_quantity then
    perform private.notify_ops(i.company_id, 'stock', 'Stock bas : ' || i.name,
      'Reste ' || trim(to_char(new.after, 'FM999999990.###')) || ' ' || i.unit || ' (seuil ' || trim(to_char(i.min_quantity, 'FM999999990.###')) || ')', i.id);
  end if;
  return new;
end $$;
create trigger stock_movement_before before insert on public.stock_movements
  for each row execute function public.stock_movement_before();

-- Le fournisseur d'un article doit être de la même entreprise.
create or replace function public.stock_item_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.supplier_id is not null and not exists (select 1 from suppliers where id = new.supplier_id and company_id = new.company_id) then
    raise exception 'Fournisseur inconnu';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger stock_item_before before insert or update on public.stock_items
  for each row execute function public.stock_item_before();

-- ── Bons de commande
create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  status text not null default 'envoyee' check (status in ('envoyee','recue','annulee')),
  lines jsonb not null default '[]' check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) between 1 and 200),
  note text not null default '' check (length(note) <= 500),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  received_at timestamptz
);
create index on public.purchase_orders (company_id, created_at desc);

-- Réception : ajoute chaque ligne au stock (mouvements d'entrée) et clôt le bon.
create or replace function public.receive_purchase_order(oid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o purchase_orders; l jsonb;
begin
  select * into o from purchase_orders where id = oid for update;
  if o.id is null or not has_perm(o.company_id, 'ops_manage') then raise exception 'Non autorisé'; end if;
  if o.status <> 'envoyee' then raise exception 'Bon déjà traité'; end if;
  for l in select * from jsonb_array_elements(o.lines) loop
    if (l->>'item_id') is not null and coalesce((l->>'qty')::numeric, 0) > 0
       and exists (select 1 from stock_items where id = (l->>'item_id')::uuid and company_id = o.company_id) then
      insert into stock_movements (company_id, item_id, kind, quantity, note)
      values (o.company_id, (l->>'item_id')::uuid, 'entree', (l->>'qty')::numeric, 'Réception commande');
    end if;
  end loop;
  update purchase_orders set status = 'recue', received_at = now() where id = oid;
end $$;
revoke all on function public.receive_purchase_order(uuid) from public;
grant execute on function public.receive_purchase_order(uuid) to authenticated;

-- ── Pointage
create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  note text not null default '' check (length(note) <= 200),
  check (clock_out is null or clock_out >= clock_in)
);
create index on public.time_entries (company_id, clock_in desc);
create unique index time_entries_one_open on public.time_entries (company_id, user_id) where clock_out is null;

-- Un employé pointe pour lui, à l'heure du serveur ; seul un responsable corrige les heures.
create or replace function public.time_entry_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('relio.deleting', true) = 'on' then return new; end if;
  if has_perm(new.company_id, 'ops_manage') then return new; end if;
  if tg_op = 'INSERT' then
    new.user_id := auth.uid(); new.clock_in := now(); new.clock_out := null;
  else
    if old.clock_out is not null then raise exception 'Pointage déjà clôturé'; end if;
    new.user_id := old.user_id; new.company_id := old.company_id; new.clock_in := old.clock_in; new.clock_out := now();
  end if;
  return new;
end $$;
create trigger time_entry_before before insert or update on public.time_entries
  for each row execute function public.time_entry_before();

-- ── Congés et absences
create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  kind text not null default 'conges' check (kind in ('conges','maladie','absence','autre')),
  starts_on date not null,
  ends_on date not null,
  reason text not null default '' check (length(reason) <= 500),
  status text not null default 'en_attente' check (status in ('en_attente','acceptee','refusee')),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on and ends_on - starts_on <= 366)
);
create index on public.leave_requests (company_id, starts_on desc);

create or replace function public.leave_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('relio.deleting', true) = 'on' then return new; end if;
  if tg_op = 'INSERT' then
    new.user_id := auth.uid(); new.status := 'en_attente'; new.decided_by := null; new.decided_at := null;
  else
    if not has_perm(old.company_id, 'ops_manage') then raise exception 'Non autorisé'; end if;
    new.user_id := old.user_id; new.company_id := old.company_id;
    if new.status is distinct from old.status then new.decided_by := auth.uid(); new.decided_at := now(); end if;
  end if;
  return new;
end $$;
create trigger leave_before before insert or update on public.leave_requests
  for each row execute function public.leave_before();

create or replace function public.leave_after() returns trigger
language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if tg_op = 'INSERT' then
    select trim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')) into who from profiles where id = new.user_id;
    perform private.notify_ops(new.company_id, 'leave', 'Demande d''absence', coalesce(nullif(who, ''), 'Un membre') || ' : du '
      || to_char(new.starts_on, 'DD/MM') || ' au ' || to_char(new.ends_on, 'DD/MM'), new.id);
  elsif new.status is distinct from old.status and new.status <> 'en_attente' then
    insert into notifications (company_id, user_id, kind, title, body, ref_id)
    values (new.company_id, new.user_id, 'leave', case new.status when 'acceptee' then 'Absence acceptée' else 'Absence refusée' end,
      'Du ' || to_char(new.starts_on, 'DD/MM') || ' au ' || to_char(new.ends_on, 'DD/MM'), new.id);
  end if;
  return new;
end $$;
create trigger leave_after after insert or update on public.leave_requests
  for each row execute function public.leave_after();

-- ── RLS
alter table public.suppliers enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.time_entries enable row level security;
alter table public.leave_requests enable row level security;

create policy suppliers_read on public.suppliers for select to authenticated using (is_member(company_id));
create policy suppliers_write on public.suppliers for all to authenticated
  using (has_perm(company_id, 'ops_manage')) with check (has_perm(company_id, 'ops_manage'));

create policy stock_read on public.stock_items for select to authenticated using (is_member(company_id));
create policy stock_write on public.stock_items for all to authenticated
  using (has_perm(company_id, 'ops_manage')) with check (has_perm(company_id, 'ops_manage'));

create policy moves_read on public.stock_movements for select to authenticated using (is_member(company_id));
create policy moves_insert on public.stock_movements for insert to authenticated with check (is_member(company_id));

create policy orders_read on public.purchase_orders for select to authenticated using (is_member(company_id));
create policy orders_write on public.purchase_orders for all to authenticated
  using (has_perm(company_id, 'ops_manage')) with check (has_perm(company_id, 'ops_manage'));

create policy time_read on public.time_entries for select to authenticated
  using (is_member(company_id) and (user_id = auth.uid() or has_perm(company_id, 'ops_manage')));
create policy time_insert on public.time_entries for insert to authenticated
  with check (is_member(company_id) and (user_id = auth.uid() or has_perm(company_id, 'ops_manage')));
create policy time_update on public.time_entries for update to authenticated
  using (is_member(company_id) and (user_id = auth.uid() or has_perm(company_id, 'ops_manage')))
  with check (is_member(company_id));
create policy time_delete on public.time_entries for delete to authenticated using (has_perm(company_id, 'ops_manage'));

create policy leave_read on public.leave_requests for select to authenticated
  using (is_member(company_id) and (user_id = auth.uid() or has_perm(company_id, 'ops_manage')));
create policy leave_insert on public.leave_requests for insert to authenticated with check (is_member(company_id));
create policy leave_update on public.leave_requests for update to authenticated
  using (has_perm(company_id, 'ops_manage')) with check (has_perm(company_id, 'ops_manage'));
create policy leave_delete on public.leave_requests for delete to authenticated
  using (is_member(company_id) and ((user_id = auth.uid() and status = 'en_attente') or has_perm(company_id, 'ops_manage')));

grant select, insert, update, delete on public.suppliers, public.stock_items, public.purchase_orders,
  public.time_entries, public.leave_requests to authenticated;
grant select, insert on public.stock_movements to authenticated;

alter publication supabase_realtime add table public.suppliers, public.stock_items, public.stock_movements,
  public.purchase_orders, public.time_entries, public.leave_requests;
