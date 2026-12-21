-- Emoji (couleur) choisi pour un produit en stock ; vide = suggestion automatique d'après le nom.
alter table public.stock_items add column emoji text not null default '' check (length(emoji) <= 16);
