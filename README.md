# Relio

Application iPhone (français) de communication interne, bibliothèque collaborative, tâches et transmission de consignes pour les entreprises. React Native · Expo SDK 58 · TypeScript · Supabase.

## Fonctionnalités (v1)

- **Accueil** : « Je suis une entreprise » / « Je suis un employé », inscription e-mail + mot de passe.
- **Entreprises** : nom, logo, métiers (Pâtissier, Cuisinier, Plombier, sélection multiple et modifiable, catégories communes mutualisées), essai de 14 jours.
- **Invitations** : codes aléatoires `XXXXX-XXXXX`, durée de validité, rôle attribué, nombre d'utilisations limité, révocables, 10 tentatives max / 15 min par compte.
- **Rôles** : Dirigeant, Responsable, Employé, plus des autorisations réglables pour chaque membre.
- **Messagerie temps réel** : canal Général, un canal par métier, canaux personnalisés, texte, vocal, photo, document, réponses, épinglage, notifications push.
- **Bibliothèque** : fiches (texte, champs, quantités, étapes, check-list, photos, documents), versionnage automatique, comparaison avant/après, restauration, détection des conflits d'édition, notification des modifications importantes, recherche globale.
- **Tâches** : priorité, échéance, responsable, pièces jointes, statut, historique des actions. **Consignes** : transmission à l'équipe suivante avec confirmations de lecture.
- **Abonnement** : forfaits et écran de gestion. Les paiements ne sont **pas** implémentés.

## Architecture

```
src/app/            écrans (expo-router) : (auth), onboarding, (tabs), channel, library, item, task, admin
src/providers/      session (AuthProvider), entreprise courante + membres + permissions (CompanyProvider)
src/trades/         registre des métiers et catégories : un métier s'ajoute en une entrée
src/lib/            client Supabase, fichiers, temps réel (useLive), permissions, forfaits, diff des versions
supabase/migrations schéma, RLS, triggers (versions, historique, notifications), RPC, stockage
supabase/functions  notify : envoi des push Expo
supabase/tests      tests SQL d'isolation et de permissions (Postgres 16 jetable)
```

L'isolation est assurée **côté serveur** : chaque table porte `company_id`, et la RLS n'autorise que les membres de l'entreprise. Les fichiers sont dans des buckets privés, sous des dossiers `<company_id>/…`, et lus via des URL signées. Les opérations sensibles (création d'entreprise, invitations, adhésion, rôles) passent par des fonctions RPC `security definer` qui vérifient les droits.

## 1. Supabase *(identifiants externes requis)*

1. Créez un projet sur supabase.com.
2. Appliquez le schéma : `npx supabase link --project-ref <ref>` puis `npx supabase db push`, ou collez `supabase/migrations/*.sql` dans l'éditeur SQL.
3. **Authentication → Providers → Email** : activé. La confirmation d'e-mail est recommandée en production.
4. Copiez `.env.example` vers `.env` et renseignez **Project Settings → API** : URL et clé `anon`.
5. Push (facultatif) :
   - `npx supabase functions deploy notify --no-verify-jwt`
   - `npx supabase secrets set NOTIFY_WEBHOOK_SECRET=<secret aléatoire>`
   - **Database → Webhooks** : deux webhooks *INSERT*, sur `public.notifications` et sur `public.messages`, vers la fonction `notify`, avec l'en-tête `x-webhook-secret: <secret>`.

## 2. GitHub

Le code est versionné sur GitHub. Pour un nouveau clone : `git clone <url> && cd relio && npm install`. Une branche par fonctionnalité, puis une pull request.
Ne versionnez jamais `.env` ni des clés `service_role` (déjà dans le `.gitignore`).

## 3. Expo EAS (build cloud, sans Xcode) *(compte Expo et Apple Developer requis)*

```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest init                     # renseigne extra.eas.projectId (requis pour les push)
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value https://... --environment production --environment preview --environment development
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value ... --environment production --environment preview --environment development
npx eas-cli@latest build --platform ios --profile development   # build de dev (Expo Go ne suffit pas : modules natifs)
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios
```

EAS gère les certificats et la clé APNs (push) lors du premier build. Ajustez `ios.bundleIdentifier` dans `app.json`.

En local : `npm start`, puis ouvrez l'app avec le build de développement.

## Tests

```bash
npm run typecheck   # TypeScript
npm test            # logique : métiers, permissions, diff des versions, essai
npm run test:db     # Postgres 16 local : isolation entre entreprises, invitations (révocation, expiration, limite, anti force brute),
                    # permissions, versions, conflits d'édition entre employés, tâches, consignes, stockage
```

`test:db` reproduit le minimum de Supabase (rôles, `auth.uid()`, `storage`) sans Docker. Le transport temps réel n'est pas couvert. Il repose sur Supabase Realtime, qui applique aussi la RLS. À vérifier sur un vrai projet avec deux appareils.

## Abonnements (à brancher)

- Les colonnes `plan`, `subscription_status`, `trial_ends_at` et `max_members` ne sont modifiables que par `service_role`, grâce au trigger `protect_company`. L'application ne peut donc rien activer.
- Intégration prévue : achats intégrés StoreKit, par exemple avec RevenueCat (`react-native-purchases`), et produits `relio.starter|pro|business` (`src/lib/plans.ts`). Un webhook serveur, sous forme de fonction Edge avec `service_role`, met ensuite à jour `companies`. Si l'abonnement est vendu dans l'app iOS, Apple impose l'In-App Purchase.
- Adhésion bloquée si l'essai a expiré ou si la limite d'employés est atteinte.
