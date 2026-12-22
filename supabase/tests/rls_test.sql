-- Tests : isolation entre entreprises, invitations, permissions, versions, synchronisation.
\set QUIET on
create function public._as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), false);
  execute 'set role authenticated';
end $$;
create function public._fails(q text, hint text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then return; end;
  raise exception 'ÉCHEC attendu non survenu : %', hint;
end $$;
create function public._check(cond boolean, label text) returns void language plpgsql as $$
begin if not coalesce(cond, false) then raise exception 'ÉCHEC : %', label; end if; end $$;
grant execute on function public._as, public._fails, public._check to authenticated;

insert into auth.users (id, email, raw_user_meta_data) values
 ('a0000000-0000-0000-0000-000000000001','a1@a.fr','{"first_name":"Alice","last_name":"Dir"}'),
 ('a0000000-0000-0000-0000-000000000002','a2@a.fr','{"first_name":"Arno","last_name":"Emp"}'),
 ('a0000000-0000-0000-0000-000000000003','a3@a.fr','{"first_name":"Anna","last_name":"Resp"}'),
 ('b0000000-0000-0000-0000-000000000001','b1@b.fr','{"first_name":"Bob","last_name":"Dir"}'),
 ('c0000000-0000-0000-0000-000000000001','c1@c.fr','{}');
select _check((select count(*) = 5 from profiles), 'profils créés par trigger');

create temp table ctx (k text primary key, v text);
grant all on ctx to authenticated;

-- ── Entreprise A (coffee shop : pâtissier + cuisinier) et B (plombier)
select _as('a0000000-0000-0000-0000-000000000001');
insert into ctx select 'A', create_company('Café Lumière', array['patissier','cuisinier']);
insert into ctx select 'invA', (create_invitation((select v::uuid from ctx where k='A'))).code;
insert into ctx select 'invAresp', (create_invitation((select v::uuid from ctx where k='A'), 'responsable')).code;
select _check((select count(*) = 3 from channels), 'A : Général + 2 canaux métier');

select _as('b0000000-0000-0000-0000-000000000001');
insert into ctx select 'B', create_company('Plomberie Bleue', array['plombier']);
insert into ctx select 'invB', (create_invitation((select v::uuid from ctx where k='B'))).code;
insert into library_items (company_id, category, title, content)
  select v::uuid, 'fiches_intervention', 'Fuite secrète B', '{"text":"confidentiel"}' from ctx where k='B';

-- ── Employés rejoignent A
select _as('a0000000-0000-0000-0000-000000000002');
select _check(join_company(' ' || replace(lower((select v from ctx where k='invA')), '-', ' ')) = (select v::uuid from ctx where k='A'), 'A2 rejoint A (casse, tirets et espaces ignorés)');
select _as('a0000000-0000-0000-0000-000000000003');
select join_company((select v from ctx where k='invAresp'));
select _check((select role = 'responsable' from memberships where user_id = auth.uid()), 'rôle issu de l''invitation');

-- ── Isolation : A ne voit rien de B
select _as('a0000000-0000-0000-0000-000000000002');
select _check((select count(*) = 1 from companies), 'A2 ne voit que son entreprise');
select _check((select count(*) = 0 from library_items where title like '%B'), 'A2 ne voit pas les fiches de B');
select _check((select count(*) = 0 from search_all((select v::uuid from ctx where k='B'), 'Fuite')), 'recherche globale isolée');
select _check((select count(*) = 0 from profiles where id = 'b0000000-0000-0000-0000-000000000001'), 'profils de B invisibles');
select _check((select count(*) = 0 from invitations), 'employé ne voit pas les invitations');
select _fails($$insert into library_items (company_id, category, title) select v::uuid, 'x', 'intrusion' from ctx where k='B'$$, 'écriture fiche dans B');
select _fails($$insert into messages (company_id, channel_id, body) select (select v::uuid from ctx where k='B'), (select id from channels limit 1), 'x'$$, 'message dans B');
select _fails($$insert into messages (company_id, channel_id, body) select (select v::uuid from ctx where k='A'), (select id from channels where company_id <> (select v::uuid from ctx where k='A') limit 1), 'x'$$, 'canal d''une autre entreprise');
select _fails($$select create_invitation((select v::uuid from ctx where k='A'))$$, 'employé crée invitation');
update companies set name = 'Pirate', max_members = 999;
select _check((select name = 'Café Lumière' from companies), 'employé ne renomme pas l''entreprise');
insert into storage.objects (bucket_id, name) select 'company-files', v || '/doc.pdf' from ctx where k='A';
select _fails($$insert into storage.objects (bucket_id, name) select 'company-files', v || '/x.pdf' from ctx where k='B'$$, 'stockage chez B');

select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from storage.objects), 'B ne voit pas les fichiers de A');
select _check((select count(*) = 0 from messages m join channels c on c.id = m.channel_id where c.company_id <> (select v::uuid from ctx where k='B')), 'B isolé des messages de A');
update companies set name = 'Plomberie Bleue SAS';
select _check((select name = 'Plomberie Bleue SAS' from companies), 'dirigeant renomme son entreprise');
select _fails($$update companies set max_members = 999$$, 'dirigeant ne modifie pas l''abonnement');
select _fails($$update companies set subscription_status = 'active'$$, 'pas d''activation simulée');
update companies set trades = array['plombier','cuisinier'];
select _check((select count(*) = 3 from channels), 'ajout de métier : canal créé sans doublon');
update companies set trades = array['plombier','cuisinier','electricien','aide_domicile'];
select _check((select count(*) = 2 from channels where name in ('Électricité', 'Interventions à domicile')), 'nouveaux métiers : canaux bien nommés');
update companies set trades = array['plombier','cuisinier'];

-- ── Invitations : révocation, expiration, limite
select _as('c0000000-0000-0000-0000-000000000001');
select _check(join_company('ZZZZZ-ZZZZZ') is null, 'code inconnu refusé');
select _as('b0000000-0000-0000-0000-000000000001');
select revoke_invitation((select id from invitations where code = (select v from ctx where k='invB')));
select _as('c0000000-0000-0000-0000-000000000001');
select _check(join_company((select v from ctx where k='invB')) is null, 'code révoqué refusé');
reset role;
update companies set max_members = 3 where id = (select v::uuid from ctx where k='A');
select _as('c0000000-0000-0000-0000-000000000001');
select _fails($$select join_company((select v from ctx where k='invA'))$$, 'limite d''employés');
reset role;
update companies set max_members = 10, trial_ends_at = now() - interval '1 day' where id = (select v::uuid from ctx where k='A');
select _as('c0000000-0000-0000-0000-000000000001');
select _fails($$select join_company((select v from ctx where k='invA'))$$, 'essai expiré');
reset role;
update companies set trial_ends_at = now() + interval '14 days' where id = (select v::uuid from ctx where k='A');
-- Anti force brute
select _as('c0000000-0000-0000-0000-000000000001');
do $$ begin for i in 1..12 loop begin perform join_company('AAAAA-AAAA' || i); exception when others then null; end; end loop; end $$;
select _fails($$select join_company((select v from ctx where k='invA'))$$, 'limitation des tentatives');

-- ── Bibliothèque : synchronisation, versions, restauration, permissions
select _as('a0000000-0000-0000-0000-000000000001');
with x as (insert into library_items (company_id, category, title, content)
  select v::uuid, 'recettes_patisserie', 'Tarte au citron', '{"text":"v1","ingredients":[{"name":"Citron","qty":"4","unit":"pc"}]}' from ctx where k='A' returning id) insert into ctx select 'item', id from x;
select _as('a0000000-0000-0000-0000-000000000002');
-- Mise à jour optimiste (version attendue = 1) par l'employé A2
update library_items set content = '{"text":"v2","_important":true,"_note":"Moins de sucre"}' where id = (select v::uuid from ctx where k='item') and version = 1;
select _as('a0000000-0000-0000-0000-000000000003');
-- A3 éditait la version 1 en parallèle : sa mise à jour ne s'applique pas (conflit détecté)
with u as (update library_items set content = '{"text":"conflit"}' where id = (select v::uuid from ctx where k='item') and version = 1 returning 1)
select _check((select count(*) = 0 from u), 'conflit de version détecté');
select _check((select content->>'text' = 'v2' and version = 2 and not content ? '_note' from library_items where id = (select v::uuid from ctx where k='item')), 'A3 voit immédiatement la v2 de A2');
select _check((select count(*) = 2 from library_versions where item_id = (select v::uuid from ctx where k='item')), '2 versions conservées');
select _check((select edited_by = 'a0000000-0000-0000-0000-000000000002' and important and note = 'Moins de sucre' from library_versions where version = 2), 'auteur et note de version');
select _check((select count(*) = 1 from notifications where kind = 'library'), 'A3 notifié (modif importante)');
select restore_library_version((select id from library_versions where item_id = (select v::uuid from ctx where k='item') and version = 1));
select _check((select content->>'text' = 'v1' and version = 3 from library_items where id = (select v::uuid from ctx where k='item')), 'restauration = nouvelle version');
select _as('a0000000-0000-0000-0000-000000000002');
select _fails($$select restore_library_version((select id from library_versions where version = 1 limit 1))$$, 'employé ne restaure pas');
select _check((select count(*) = 0 from notifications where kind = 'library'), 'A2 (auteur) non notifié de sa propre modif');

-- Dirigeant retire le droit d'édition à A2
select _as('a0000000-0000-0000-0000-000000000001');
select update_member((select v::uuid from ctx where k='A'), 'a0000000-0000-0000-0000-000000000002', 'employe', '{"library_edit":false}');
select _fails($$select update_member((select v::uuid from ctx where k='A'), 'a0000000-0000-0000-0000-000000000001', 'employe', '{}')$$, 'propriétaire protégé');
select _as('a0000000-0000-0000-0000-000000000002');
update library_items set title = 'Hack' where id = (select v::uuid from ctx where k='item');
select _check((select title = 'Tarte au citron' from library_items where id = (select v::uuid from ctx where k='item')), 'édition retirée respectée');
select _fails($$insert into memberships (company_id, user_id, role) select v::uuid, auth.uid(), 'dirigeant' from ctx where k='B'$$, 'auto-ajout membre');
select _fails($$update memberships set role = 'dirigeant' where user_id = auth.uid()$$, 'auto-promotion');

-- ── Messagerie
insert into messages (company_id, channel_id, body)
  select c.company_id, c.id, 'Bonjour équipe' from channels c where c.is_general;
update messages set pinned = true;
select _check((select not pinned from messages limit 1), 'message non épinglé par employé');
select _fails($$insert into channels (company_id, name, created_by) select v::uuid, 'Pirates', auth.uid() from ctx where k='A'$$, 'employé ne crée pas de canal');
select _as('a0000000-0000-0000-0000-000000000003');
update messages set pinned = true;
select _check((select pinned from messages limit 1), 'responsable épingle');
select _fails($$update messages set body = 'modifié'$$, 'contenu immuable');
insert into channels (company_id, name, created_by) select v::uuid, 'Salle', auth.uid() from ctx where k='A';

-- ── Modération : signalement et blocage
select _as('a0000000-0000-0000-0000-000000000001');
insert into messages (company_id, channel_id, body) select c.company_id, c.id, 'Message à signaler' from channels c where c.is_general;
select _as('a0000000-0000-0000-0000-000000000002');
insert into content_reports (company_id, message_id, reason)
  select company_id, id, 'Insultant' from messages where body = 'Message à signaler';
select _check((select reported_user = 'a0000000-0000-0000-0000-000000000001' and excerpt = 'Message à signaler' from content_reports), 'signalement : auteur et extrait remplis');
update content_reports set status = 'traite';
select _check((select status = 'ouvert' from content_reports), 'employé ne traite pas un signalement');
insert into user_blocks (company_id, blocked_id) select v::uuid, 'a0000000-0000-0000-0000-000000000001' from ctx where k='A';
select _check((select count(*) = 0 from messages where author_id = 'a0000000-0000-0000-0000-000000000001'), 'messages du membre bloqué masqués');
select _fails($$insert into user_blocks (company_id, blocked_id) select v::uuid, 'b0000000-0000-0000-0000-000000000001' from ctx where k='A'$$, 'bloquer un non-membre');
delete from user_blocks;
select _check((select count(*) >= 1 from messages where author_id = 'a0000000-0000-0000-0000-000000000001'), 'débloquer : messages visibles');
select _as('a0000000-0000-0000-0000-000000000003');
select _check((select count(*) = 1 from notifications where kind = 'report'), 'responsable notifié du signalement');
update content_reports set status = 'traite';
select _check((select status = 'traite' and handled_by = 'a0000000-0000-0000-0000-000000000003' from content_reports), 'responsable traite le signalement');
delete from messages where body = 'Message à signaler';
select _check((select count(*) = 0 from messages where body = 'Message à signaler'), 'responsable supprime le message signalé');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from content_reports), 'signalements isolés entre entreprises');
select _as('a0000000-0000-0000-0000-000000000003');

-- ── Tâches et transmissions
with x as (insert into tasks (company_id, title, priority, assignee_id)
  select v::uuid, 'Inventaire chambre froide', 'haute', 'a0000000-0000-0000-0000-000000000002' from ctx where k='A' returning id) insert into ctx select 'task', id from x;
select _as('a0000000-0000-0000-0000-000000000002');
select _check((select count(*) = 1 from notifications where kind = 'task'), 'assigné notifié');
update tasks set status = 'en_cours' where id = (select v::uuid from ctx where k='task');
select _fails($$update tasks set assignee_id = 'a0000000-0000-0000-0000-000000000001' where id = (select v::uuid from ctx where k='task')$$, 'employé ne réattribue pas');
select _fails($$insert into tasks (company_id, title, assignee_id) select v::uuid, 't', 'b0000000-0000-0000-0000-000000000001' from ctx where k='A'$$, 'attribution hors entreprise');
update tasks set status = 'terminee' where id = (select v::uuid from ctx where k='task');
select _check((select count(*) = 3 from task_events where task_id = (select v::uuid from ctx where k='task')), 'historique des actions');
with x as (insert into handovers (company_id, shift, body)
  select v::uuid, 'Soir', 'Pâte sablée au frais' from ctx where k='A' returning id) insert into ctx select 'ho', id from x;
select _as('a0000000-0000-0000-0000-000000000003');
insert into handover_reads (handover_id, company_id) select (select v::uuid from ctx where k='ho'), v::uuid from ctx where k='A';
select _check((select count(*) = 1 from handover_reads), 'confirmation de lecture');
with x as (insert into tasks (company_id, title) select v::uuid, 'Sans responsable' from ctx where k='A' returning id) insert into ctx select 'free', id from x;
select _as('a0000000-0000-0000-0000-000000000002');
update tasks set assignee_id = auth.uid() where id = (select v::uuid from ctx where k='free');
select _check((select assignee_id = auth.uid() from tasks where id = (select v::uuid from ctx where k='free')), 'employé prend une tâche libre');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from tasks) and (select count(*) = 0 from handovers) and (select count(*) = 0 from task_events), 'B isolé des tâches de A');
select _fails($$insert into handover_reads (handover_id, company_id) select (select v::uuid from ctx where k='ho'), v::uuid from ctx where k='B'$$, 'lecture croisée');
-- Catégories personnalisées
select _as('a0000000-0000-0000-0000-000000000001');
insert into library_categories (company_id, label) select v::uuid, 'Viennoiseries' from ctx where k='A';
select _check((select count(*) = 1 from library_categories), 'dirigeant crée une catégorie');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from library_categories), 'B isolé des catégories de A');
select _fails($$insert into library_categories (company_id, label) select v::uuid, 'Intrus' from ctx where k='A'$$, 'catégorie chez une autre entreprise');
-- Opérations : températures, check-lists, DLC, planning
select _as('a0000000-0000-0000-0000-000000000001');
with x as (insert into equipments (company_id, name, kind, min_temp, max_temp) select v::uuid, 'Frigo pâtisserie', 'froid', 0, 4 from ctx where k='A' returning id) insert into ctx select 'eq', id from x;
with x as (insert into checklists (company_id, title, items) select v::uuid, 'Fermeture', array['Sols','Plans de travail'] from ctx where k='A' returning id) insert into ctx select 'cl', id from x;
select _as('a0000000-0000-0000-0000-000000000002');
select _fails($$insert into equipments (company_id, name) select v::uuid, 'x' from ctx where k='A'$$, 'employé ne crée pas d''équipement');
insert into temperature_logs (company_id, equipment_id, value) select (select v::uuid from ctx where k='A'), (select v::uuid from ctx where k='eq'), 3;
insert into temperature_logs (company_id, equipment_id, value, note) select (select v::uuid from ctx where k='A'), (select v::uuid from ctx where k='eq'), 9, 'porte ouverte';
select _check((select count(*) = 1 from temperature_logs where not ok), 'relevé hors limites détecté');
insert into checklist_checks (company_id, checklist_id, period, item) select (select v::uuid from ctx where k='A'), (select v::uuid from ctx where k='cl'), current_date, 1;
select _fails($$insert into checklist_checks (company_id, checklist_id, period, item) select (select v::uuid from ctx where k='A'), (select v::uuid from ctx where k='cl'), current_date, 5$$, 'élément de check-list inexistant');
insert into products (company_id, name, lot, dlc) select v::uuid, 'Crème pâtissière', 'L12', current_date + 2 from ctx where k='A';
select _fails($$insert into shifts (company_id, user_id, starts_at, ends_at) select v::uuid, auth.uid(), now(), now() + interval '8 hours' from ctx where k='A'$$, 'employé ne planifie pas');
select _as('a0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 1 from notifications where kind = 'temperature'), 'dirigeant alerté (température)');
insert into shifts (company_id, user_id, starts_at, ends_at, label) select v::uuid, 'a0000000-0000-0000-0000-000000000002', now(), now() + interval '8 hours', 'Matin' from ctx where k='A';
select _fails($$insert into shifts (company_id, user_id, starts_at, ends_at) select v::uuid, 'b0000000-0000-0000-0000-000000000001', now(), now() + interval '1 hour' from ctx where k='A'$$, 'planning hors entreprise');
insert into calendar_tokens default values;
select _check((select count(*) = 1 from calendar_tokens), 'jeton calendrier');
select _as('a0000000-0000-0000-0000-000000000002');
select _check((select count(*) = 1 from notifications where kind = 'shift'), 'employé notifié du planning');
select _check((select count(*) = 0 from calendar_tokens), 'jeton calendrier privé');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from equipments) and (select count(*) = 0 from temperature_logs) and (select count(*) = 0 from checklists)
  and (select count(*) = 0 from checklist_checks) and (select count(*) = 0 from products) and (select count(*) = 0 from shifts), 'B isolé des opérations de A');
select _fails($$insert into temperature_logs (company_id, equipment_id, value) select (select v::uuid from ctx where k='B'), (select v::uuid from ctx where k='eq'), 3$$, 'relevé sur équipement d''une autre entreprise');
select _fails($$insert into products (company_id, name, dlc) select v::uuid, 'Intrus', current_date from ctx where k='A'$$, 'DLC chez une autre entreprise');
-- Stock, commandes, pointage, congés
select _as('a0000000-0000-0000-0000-000000000001');
with x as (insert into suppliers (company_id, name, email) select v::uuid, 'Grossiste Lumière', 'cmd@grossiste.fr' from ctx where k='A' returning id) insert into ctx select 'sup', id from x;
with x as (insert into stock_items (company_id, name, unit, quantity, min_quantity, par_quantity, price, supplier_id)
  select v::uuid, 'Farine T55', 'kg', 20, 5, 25, 0.9, (select v::uuid from ctx where k='sup') from ctx where k='A' returning id) insert into ctx select 'farine', id from x;
select _as('a0000000-0000-0000-0000-000000000002');
select _fails($$insert into stock_items (company_id, name) select v::uuid, 'x' from ctx where k='A'$$, 'employé ne crée pas d''article');
insert into stock_movements (company_id, item_id, kind, quantity) select (select v::uuid from ctx where k='A'), (select v::uuid from ctx where k='farine'), 'sortie', 16;
select _check((select quantity = 4 from stock_items where id = (select v::uuid from ctx where k='farine')), 'sortie de stock appliquée');
update stock_items set quantity = 100;
select _check((select quantity = 4 from stock_items where id = (select v::uuid from ctx where k='farine')), 'quantité inchangée sans mouvement');
insert into time_entries (company_id, clock_in) select v::uuid, now() - interval '3 days' from ctx where k='A';
select _check((select clock_in > now() - interval '1 minute' from time_entries), 'pointage à l''heure du serveur');
select _fails($$insert into time_entries (company_id) select v::uuid from ctx where k='A'$$, 'un seul pointage ouvert');
update time_entries set clock_out = now();
select _fails($$update time_entries set note = 'x' where clock_out is not null$$, 'pointage clôturé non modifiable');
insert into leave_requests (company_id, kind, starts_on, ends_on, status) select v::uuid, 'conges', current_date + 7, current_date + 10, 'acceptee' from ctx where k='A';
select _check((select status = 'en_attente' from leave_requests), 'demande d''absence en attente');
update leave_requests set status = 'acceptee';
select _check((select status = 'en_attente' from leave_requests), 'employé ne valide pas son absence');
select _as('a0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 1 from notifications where kind = 'stock'), 'dirigeant alerté (stock bas)');
select _check((select count(*) = 1 from notifications where kind = 'leave'), 'dirigeant notifié (absence)');
select _check((select count(*) = 1 from time_entries), 'dirigeant voit les pointages');
update leave_requests set status = 'acceptee';
with x as (insert into purchase_orders (company_id, supplier_id, lines) select v::uuid, (select v::uuid from ctx where k='sup'),
  jsonb_build_array(jsonb_build_object('item_id', (select v from ctx where k='farine'), 'name', 'Farine T55', 'qty', 21)) from ctx where k='A' returning id)
  insert into ctx select 'po', id from x;
select receive_purchase_order((select v::uuid from ctx where k='po'));
select _check((select quantity = 25 from stock_items where id = (select v::uuid from ctx where k='farine')), 'réception commande ajoutée au stock');
select _fails($$select receive_purchase_order((select v::uuid from ctx where k='po'))$$, 'commande reçue une seule fois');
select _as('a0000000-0000-0000-0000-000000000002');
select _check((select count(*) = 1 from notifications where kind = 'leave'), 'employé notifié de la décision');
select _fails($$select receive_purchase_order((select v::uuid from ctx where k='po'))$$, 'employé ne réceptionne pas');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from suppliers) and (select count(*) = 0 from stock_items) and (select count(*) = 0 from stock_movements)
  and (select count(*) = 0 from purchase_orders) and (select count(*) = 0 from time_entries) and (select count(*) = 0 from leave_requests), 'B isolé du stock et RH de A');
select _fails($$insert into stock_movements (company_id, item_id, kind, quantity) select (select v::uuid from ctx where k='B'), (select v::uuid from ctx where k='farine'), 'sortie', 1$$, 'mouvement sur article d''une autre entreprise');
select _fails($$select receive_purchase_order((select v::uuid from ctx where k='po'))$$, 'réception hors entreprise');
-- Heures supplémentaires
select _as('a0000000-0000-0000-0000-000000000002');
insert into overtime_entries (company_id, work_date, hours, note, status) select v::uuid, date_trunc('month', current_date)::date - 3, 2.5, 'Inventaire', 'validee' from ctx where k='A';
insert into overtime_entries (company_id, work_date, hours) select v::uuid, date_trunc('month', current_date)::date - 10, 1 from ctx where k='A';
select _check((select count(*) = 2 and bool_and(status = 'a_valider') from overtime_entries), 'heures sup en attente de validation');
update overtime_entries set status = 'validee';
select _check((select bool_and(status = 'a_valider') from overtime_entries), 'employé ne valide pas ses heures sup');
select _as('a0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 2 from overtime_entries), 'dirigeant voit les heures sup');
update overtime_entries set status = 'validee' where hours = 1;
reset role;
select set_config('request.jwt.claim.sub', '', false);
select _check(private.overtime_monthly_digest() >= 1, 'récapitulatif mensuel');
select _as('a0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 1 from notifications where kind = 'overtime' and body like '3.5 h%'), 'dirigeant reçoit le récap mensuel');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from overtime_entries) and (select count(*) = 0 from notifications where kind = 'overtime'), 'B isolé des heures sup de A');
select _fails($$insert into overtime_entries (company_id, hours) select v::uuid, 2 from ctx where k='A'$$, 'heures sup chez une autre entreprise');
-- Commandes clients
select _as('a0000000-0000-0000-0000-000000000001');
with x as (insert into customer_orders (company_id, client_name, client_phone, due_at, lines, total, deposit, assigned_to)
  select v::uuid, 'Mme Martin', '0600000000', ((now() at time zone 'Europe/Paris')::date + 1 + time '10:00') at time zone 'Europe/Paris',
  '[{"label":"Fraisier 8 parts","qty":1,"price":32}]', 32, 10, 'a0000000-0000-0000-0000-000000000002' from ctx where k='A' returning id)
  insert into ctx select 'order', id from x;
select _check((select created_by = 'a0000000-0000-0000-0000-000000000001' from customer_orders), 'commande : auteur forcé');
select _fails($$insert into customer_orders (company_id, client_name, due_at, assigned_to) select v::uuid, 'X', now(), 'b0000000-0000-0000-0000-000000000001' from ctx where k='A'$$, 'responsable hors entreprise refusé');
select _as('a0000000-0000-0000-0000-000000000002');
select _check((select count(*) = 1 from notifications where kind = 'order'), 'responsable de la commande notifié');
update customer_orders set status = 'livree', signature = 'M0 0 L10 10', signed_by = 'Mme Martin';
select _check((select status = 'livree' and signed_at is not null from customer_orders), 'employé livre et fait signer');
delete from customer_orders where client_name = 'Mme Martin';
select _check((select count(*) = 1 from customer_orders), 'commande toujours là');
insert into customer_orders (company_id, due_at, description, servings) select v::uuid, now() + interval '3 days', 'Gâteau mangue passion', '8-10 pers.' from ctx where k='A';
select _check((select count(*) = 1 from customer_orders where client_name = '' and servings = '8-10 pers.'), 'commande minimale sans client');
delete from customer_orders where description = 'Gâteau mangue passion';
update customer_orders set status = 'a_preparer';
reset role;
select set_config('request.jwt.claim.sub', '', false);
select _check(private.orders_reminder() >= 1, 'rappel des commandes du lendemain');
select _as('a0000000-0000-0000-0000-000000000003');
select _check((select count(*) = 1 from notifications where kind = 'order' and title like 'Demain : 1%'), 'responsable reçoit le rappel');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from customer_orders), 'B isolé des commandes de A');
update customer_orders set status = 'annulee';
select _fails($$insert into customer_orders (company_id, client_name, due_at) select v::uuid, 'Intrus', now() from ctx where k='A'$$, 'commande chez une autre entreprise');
reset role;
select _check((select status = 'a_preparer' from customer_orders), 'B ne modifie pas la commande de A');
-- Lectures obligatoires
select _as('a0000000-0000-0000-0000-000000000002');
select _fails($$insert into mandatory_reads (item_id) select v::uuid from ctx where k='item'$$, 'employé ne rend pas une fiche obligatoire');
select _as('a0000000-0000-0000-0000-000000000001');
insert into mandatory_reads (item_id) select v::uuid from ctx where k='item';
select _as('a0000000-0000-0000-0000-000000000002');
select _check((select count(*) = 1 from notifications where kind = 'library' and title like 'Lecture obligatoire%'), 'employé notifié de la lecture obligatoire');
insert into library_acks (item_id) select v::uuid from ctx where k='item';
select _check((select a.version = i.version and a.user_id = 'a0000000-0000-0000-0000-000000000002' from library_acks a join library_items i on i.id = a.item_id), 'lu et compris enregistré à la bonne version');
insert into library_acks (item_id, user_id) select v::uuid, 'a0000000-0000-0000-0000-000000000003' from ctx where k='item' on conflict (item_id, user_id) do nothing;
select _as('a0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 1 from library_acks) and not exists (select 1 from library_acks where user_id = 'a0000000-0000-0000-0000-000000000003'), 'dirigeant voit qui a lu ; pas de confirmation au nom d''un autre');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from mandatory_reads) and (select count(*) = 0 from library_acks), 'B isolé des lectures de A');
select _fails($$insert into library_acks (item_id) select v::uuid from ctx where k='item'$$, 'B ne confirme pas une fiche de A');
-- Programme
select _as('a0000000-0000-0000-0000-000000000003');
insert into program_items (company_id, day, text, assignees) select v::uuid, current_date + 1, 'Crémeux passion Arno', array['a0000000-0000-0000-0000-000000000002'::uuid, 'b0000000-0000-0000-0000-000000000001'::uuid] from ctx where k='A';
select _check((select assignees = array['a0000000-0000-0000-0000-000000000002'::uuid] from program_items), 'programme : seuls les membres sont cités');
select _as('a0000000-0000-0000-0000-000000000002');
select _check((select count(*) = 1 from notifications where kind = 'program' and body = 'Crémeux passion Arno'), 'membre cité notifié');
update program_items set done = true;
select _check((select done and done_by = 'a0000000-0000-0000-0000-000000000002' from program_items), 'employé coche une ligne');
delete from program_items;
select _check((select count(*) = 1 from program_items), 'employé ne supprime pas la ligne d''un autre');
select _as('b0000000-0000-0000-0000-000000000001');
select _check((select count(*) = 0 from program_items), 'B isolé du programme de A');
select _fails($$insert into program_items (company_id, day, text) select v::uuid, current_date, 'x' from ctx where k='A'$$, 'programme chez une autre entreprise');
select _as('a0000000-0000-0000-0000-000000000003');
delete from program_items;
select _check((select count(*) = 0 from program_items), 'responsable supprime sa ligne');
-- Connexion Google / Apple : prénom et nom repris du fournisseur
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('d0000000-0000-0000-0000-000000000009', 'g@test.fr', '{"full_name":"Yotam Ben David","avatar_url":"x"}');
select _check((select first_name = 'Yotam' and last_name = 'Ben David' from profiles where id = 'd0000000-0000-0000-0000-000000000009'), 'profil Google : prénom et nom');
-- Suppression de compte
select _as('a0000000-0000-0000-0000-000000000002');
select delete_my_account();
reset role;
select _check((select count(*) = 0 from auth.users where id = 'a0000000-0000-0000-0000-000000000002'), 'employé supprime son compte');
select _check((select count(*) = 1 from companies where id = (select v::uuid from ctx where k='A')), 'entreprise A conservée');
select _as('b0000000-0000-0000-0000-000000000001');
select delete_my_account();
reset role;
select _check((select count(*) = 0 from companies where id = (select v::uuid from ctx where k='B')), 'dirigeant supprime compte + entreprise');
reset role;
