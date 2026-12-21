-- Comptes de test du site (jamais de vrais comptes). À exécuter dans Supabase › SQL Editor.
-- Mot de passe : E2e-Relio-2026!  (ou variable E2E_PASSWORD)

-- 1) PRÉPARER : crée les 3 comptes confirmés s'ils n'existent pas, et retire leurs entreprises de test.
delete from public.companies where id in (
  select m.company_id from public.memberships m join auth.users u on u.id = m.user_id where u.email like 'e2e-%@relio.test');
do $$ declare e text; uid uuid; begin
  foreach e in array array['e2e-owner-a@relio.test','e2e-emp-a@relio.test','e2e-owner-b@relio.test'] loop
    continue when exists (select 1 from auth.users where email = e);
    uid := gen_random_uuid();
    insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
    values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',e,extensions.crypt('E2e-Relio-2026!',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
    insert into auth.identities(id,user_id,provider_id,identity_data,provider,created_at,updated_at,last_sign_in_at)
    values(gen_random_uuid(),uid,uid::text,jsonb_build_object('sub',uid::text,'email',e,'email_verified',true),'email',now(),now(),now());
  end loop;
end $$;

-- 2) SUPPRIMER (après les tests) : décommentez.
-- delete from public.companies where id in (select m.company_id from public.memberships m join auth.users u on u.id = m.user_id where u.email like 'e2e-%@relio.test');
-- delete from auth.users where email like 'e2e-%@relio.test';
