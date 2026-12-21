-- Commandes simplifiées : rien d'obligatoire sauf la date ; « pour qui » et description libres, nombre de parts.
alter table public.customer_orders drop constraint customer_orders_client_name_check;
alter table public.customer_orders alter column client_name set default '';
alter table public.customer_orders add constraint customer_orders_client_name_check check (length(client_name) <= 120);
alter table public.customer_orders add column description text not null default '' check (length(description) <= 1000);
alter table public.customer_orders add column servings text not null default '' check (length(servings) <= 30);

create or replace function public.customer_order_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.assigned_to is not null and new.assigned_to is distinct from auth.uid()
     and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to) then
    insert into notifications (company_id, user_id, kind, title, body, ref_id)
    values (new.company_id, new.assigned_to, 'order',
      'Commande : ' || coalesce(nullif(new.client_name, ''), nullif(left(new.description, 60), ''), 'sans nom'),
      'Pour le ' || to_char(new.due_at at time zone 'Europe/Paris', 'DD/MM à HH24"h"MI'), new.id);
  end if;
  return new;
end $$;
