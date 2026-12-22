-- Annuaire de fournisseurs : lien vers le site/app du fournisseur et référence au catalogue.
alter table public.suppliers
  add column if not exists website text not null default ''
    check (website = '' or (website ~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}(/\S*)?$' and length(website) <= 300)),
  add column if not exists catalog_key text
    check (catalog_key is null or catalog_key ~ '^[a-z0-9_-]{1,40}$');
