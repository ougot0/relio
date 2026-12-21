-- Les icônes pâtisserie Relio sont stockées sous la forme « rl:<id> » (plus long qu'un emoji).
alter table public.stock_items drop constraint if exists stock_items_emoji_check;
alter table public.stock_items add constraint stock_items_emoji_check check (length(emoji) <= 40);
