-- Connexion Google / Apple : prénom et nom repris des métadonnées du fournisseur.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  nm text := trim(coalesce(m->>'full_name', m->>'name', ''));
begin
  insert into profiles (id, first_name, last_name)
  values (new.id,
    left(coalesce(nullif(m->>'first_name',''), nullif(m->>'given_name',''), split_part(nm, ' ', 1)), 60),
    left(coalesce(nullif(m->>'last_name',''), nullif(m->>'family_name',''), nullif(trim(substr(nm, length(split_part(nm, ' ', 1)) + 1)), ''), ''), 60))
  on conflict do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
