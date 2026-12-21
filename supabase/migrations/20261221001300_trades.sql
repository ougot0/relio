-- 33 métiers : libellés des canaux créés automatiquement (miroir de src/trades/index.ts).
create or replace function public.sync_trade_channels() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text;
  labels jsonb := '{"patissier":"Pâtisserie","boulanger":"Boulangerie","chocolatier":"Chocolaterie","glacier":"Glaces",
    "cuisinier":"Cuisine","traiteur":"Traiteur","pizzaiolo":"Pizzeria","barman":"Bar","boucher":"Boucherie",
    "poissonnier":"Poissonnerie","fromager":"Fromagerie","caviste":"Cave","epicier":"Épicerie",
    "coiffeur":"Coiffure","barbier":"Barbier","estheticien":"Esthétique","tatoueur":"Tatouage","fleuriste":"Fleurs",
    "plombier":"Plomberie","electricien":"Électricité","chauffagiste":"Chauffage","serrurier":"Serrurerie",
    "menuisier":"Menuiserie","peintre":"Peinture","macon":"Maçonnerie","carreleur":"Carrelage","couvreur":"Couverture",
    "paysagiste":"Espaces verts","garagiste":"Atelier","nettoyage":"Propreté","hotellerie":"Hôtel",
    "commerce":"Boutique","aide_domicile":"Interventions à domicile"}';
begin
  foreach t in array new.trades loop
    insert into channels (company_id, name, trade)
    values (new.id, coalesce(labels->>t, initcap(t)), t)
    on conflict (company_id, name) do nothing;
  end loop;
  return new;
end $$;
revoke execute on function public.sync_trade_channels() from public, anon, authenticated;
