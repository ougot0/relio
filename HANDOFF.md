# Relio — dossier de passation (à donner à une nouvelle session Claude Code)

> Mis à jour à la fin de chaque tâche. Pour reprendre : ouvrir une nouvelle discussion dans ce dépôt,
> donner ce fichier et dire « lis HANDOFF.md et continue ».
> Dernière mise à jour : 21/12/2026.

## 1. Le projet en une phrase
Relio : application iPhone professionnelle **en français** pour les entreprises et leurs employés.
Elle centralise la communication interne, les recettes, les procédures, les tâches et la transmission
des consignes. Chaque entreprise a son espace privé, isolé côté serveur. L'abonnement est payé par
l'entreprise ; les employés ne paient rien.

## 2. Règles de travail demandées par l'utilisateur
- Parler en **français**, de façon simple : l'utilisateur n'est pas développeur.
- Utiliser le skill **token-optimization** (déjà fait) : peu de lectures inutiles, réponses concises, `CLAUDE.md` court.
- **Ne pas utiliser Expo Go** : uniquement des builds natifs via **EAS** (cloud, sans Xcode).
- **À la fin de chaque tâche, mettre à jour ce fichier `HANDOFF.md`** (tout ce qui a été discuté et fait), puis le committer.
- Pas de fonctionnalités non demandées. Signaler clairement ce qui demande des identifiants externes.
- Ne jamais simuler de vrais paiements.

## 3. Cahier des charges initial (résumé fidèle)
- **Stack** : React Native, Expo, TypeScript, Supabase (auth, base de données, stockage, temps réel), GitHub, Expo EAS. Architecture évolutive, pour ajouter facilement des métiers.
- **Accueil** : deux choix.
  - « Je suis une entreprise » : compte, nom et logo, métiers, code d'invitation, gestion des membres et des autorisations.
  - « Je suis un employé » : compte, nom, prénom, photo, code d'invitation.
  - Les codes doivent être sécurisés et révocables. Les données sont strictement isolées entre entreprises.
- **Métiers (v1)**, avec une sélection multiple et modifiable :
  - **Pâtissier** : recettes, fiches techniques, procédés de fabrication, matériel, production, procédures internes.
  - **Cuisinier** : recettes, boissons et coffee shop, fiches techniques, mise en place, menus, matériel, procédures.
  - **Plombier** : fiches d'intervention, matériel et outillage, références de pièces, procédures techniques, entretien, suivi des interventions.
  - Les catégories communes à plusieurs métiers sont mutualisées, sans doublon. Exemple : un coffee shop peut cocher Pâtissier et Cuisinier.
- **Messagerie temps réel** :
  - un canal Général, des canaux par métier, et des canaux créés par l'entreprise ;
  - texte, vocal, photos, documents, réponses, notifications, messages épinglés ;
  - le nom, la photo et l'heure de l'auteur sur chaque message.
- **Bibliothèque collaborative** :
  - fiches avec texte, quantités, étapes, photos, documents et check-lists, synchronisées pour tous ;
  - historique des versions (qui, quand, quoi, avant/après), consultation et restauration ;
  - notification lors d'une modification importante, et recherche globale.
- **Tâches et consignes** :
  - chaque tâche a une description, une priorité, une échéance, un responsable, des pièces jointes et un statut (à faire, en cours, terminée) ;
  - transmission de consignes à l'équipe suivante, avec historique et confirmations de lecture.
- **Rôles** : Dirigeant (tout), Responsable (gestion opérationnelle), Employé (selon ses autorisations).
- **Abonnement SaaS** : mensuel ou annuel, essai gratuit, plusieurs forfaits, limite d'employés et écran de gestion. Les paiements se feront plus tard, selon les règles Apple.
- **Design** : premium, minimaliste, standards iOS, mode clair et sombre. Barre du bas : Accueil, Messages, Bibliothèque, Tâches, Profil. L'interface s'adapte aux métiers choisis.

## 4. Ce qui est FAIT
### Code (dépôt GitHub `ougot0/relio`, branche `claude/intelligent-keller-w6pvrf`)
- **Base technique** : Expo SDK 58, expo-router (`src/app/`), TypeScript strict.
- **Écrans** : tous les écrans du cahier des charges.
  - `(auth)` : bienvenue et connexion. `onboarding` : création d'entreprise et adhésion par code.
  - `(tabs)` : les 5 onglets. `channel/[id]` : conversation. `library/[category]` : liste des fiches.
  - `item/[id]`, `item/edit` (édition, détection des conflits), `item/history` (versions et restauration).
  - `task/new`, `task/[id]`, `handovers` (consignes), `search`, `notifications`.
  - `admin/members`, `admin/invitations`, `admin/company`, `admin/subscription`.
- **Registre des métiers** : `src/trades/` (`index.ts` et `categories.ts`). Ajouter un métier = ajouter une entrée.
- **Permissions** : `src/lib/permissions.ts`, miroir de la fonction SQL `default_perm()`.
- **Forfaits** : `src/lib/plans.ts`. Essai de 14 jours. Starter 10 employés, 29 €/mois. Pro 30 employés, 69 €. Business 100 employés, 149 €. **Ces prix sont des valeurs provisoires**, à confirmer par l'utilisateur.
- **Base de données** : `supabase/migrations/` contient `20261221000000_init.sql` (schéma, RLS, triggers, RPC, stockage) et `20261221000100_hardening.sql` (durcissement sécurité).
- **Notifications push** : `supabase/functions/notify` (Expo Push), pas encore déployée.
- **Tests** :
  - `npm run typecheck` : OK.
  - `npm test` : 6 tests de logique, OK.
  - `npm run test:db` : tests SQL d'isolation et de permissions sur un Postgres 16 local, OK.
  - Le bundle iOS se génère avec `expo export`.
- **Docs** : `README.md` (configuration) et `CLAUDE.md` (règles pour Claude).

### Choix techniques importants
- **Code invitation invalide** : `join_company` renvoie `null` au lieu de lever une erreur. Sinon, la tentative serait annulée et l'anti-force-brute (10 essais par 15 min) ne fonctionnerait plus.
- **Abonnement** : les colonnes d'abonnement (`plan`, `subscription_status`, `trial_ends_at`, `max_members`) ne sont modifiables que côté serveur (`service_role`), grâce au trigger `protect_company`.
- **Édition concurrente** : un `UPDATE ... where version = X` ; si la fiche a changé entre-temps, l'enregistrement est refusé et un message s'affiche.
- **Jetons push** : ils sont dans une table séparée `push_tokens`, que les collègues ne peuvent pas lire.
- **Fichiers** : buckets privés `company-files` (dossier = id de l'entreprise) et `avatars` (dossier = id de l'utilisateur), lus via des URL signées.

### Supabase (fait par Claude via le connecteur Supabase)
- **Organisation** : « simplecommerce ». **Projet** : **Relio**, réf. `gvfmafzxrdugmsffaofe`, région Paris (eu-west-3), offre gratuite.
- **URL** : `https://gvfmafzxrdugmsffaofe.supabase.co`. La clé publishable est dans `eas.json` et dans `.env` local (non versionné). Cette clé est publique par conception.
- **Migrations appliquées** : `init` et `hardening`.
- **Test réel réussi, puis annulé** : un employé rejoint l'entreprise A par code et ne voit pas l'entreprise C. La base est vide.
- **Anciens projets** : les deux autres projets de l'organisation (DevisMinute, ougot0's Project) sont en pause. L'offre gratuite limite à 2 projets actifs.
- **Pas encore fait** :
  - déployer la fonction `notify` ;
  - définir le secret `NOTIFY_WEBHOOK_SECRET` ;
  - créer 2 webhooks *INSERT*, sur `notifications` et `messages`, vers `notify` ;
  - Authentication : vérifier la confirmation d'e-mail et l'URL du site.

### Maquette interactive (artefact Claude)
- **Lien** : https://claude.ai/artifact/4ubPJSzJtYVvNfVooVq3Lu (« Relio — aperçu iPhone », privée).
- **Contenu** : un iPhone cliquable avec bienvenue, création d'entreprise, adhésion par code, accueil, messages, conversation, bibliothèque, fiche recette, historique des versions, tâches, recherche et profil. Données d'exemple : « Café Lumière », Léa Martin.

## 5. EN COURS : Apple
- L'utilisateur a un compte **Apple Developer actif** et a déjà publié des applications.
- Il est en train de créer l'app dans **App Store Connect**. Il demandait ce que sont l'« identifiant de lot » (bundle ID) et l'« UGS » (SKU) ; les explications sont en section 6.
- **Bundle ID** : `com.relio.app` était **déjà pris** (refusé par Apple). Nouveau choix : `fr.relioapp.ios` (dans `app.json` → `ios.bundleIdentifier`). **Si Apple le refuse parce qu'il est déjà pris**, en choisir un autre, par exemple `com.<nom>.relio`, et **mettre à jour `app.json`** pour qu'il soit identique.
- **Team ID Apple** : `WJ2H3THJS4` (à mettre dans `eas.json` → `submit.production.ios.appleTeamId` au moment de `eas submit`).
- Étape actuelle : enregistrement de l'identifiant `fr.relioapp.ios` (formulaire rempli, cocher Push Notifications puis Enregistrer).
- **SKU** : référence interne libre, par exemple `RELIO-IOS-001`.

## 6. Pas à pas Apple (rappel)
1. **Créer l'identifiant** : developer.apple.com → Certificates, Identifiers & Profiles → Identifiers → « + ».
   - Choisir App IDs, puis App.
   - Description : `Relio`. Bundle ID : **Explicit**, `fr.relioapp.ios`.
   - Cocher **Push Notifications**, puis Continue et Register.
2. **Créer l'app** : App Store Connect → Apps → « + » → Nouvelle app.
   - Plateforme : iOS. Nom : `Relio` (s'il est pris, par exemple « Relio Équipe »). Langue principale : Français.
   - Identifiant de lot : choisir `fr.relioapp.ios` dans la liste. UGS : `RELIO-IOS-001`. Accès utilisateur : accès complet.
3. **Ensuite, avec Claude** :
   - `npx eas-cli@latest login`, puis `eas init` : renseigne `extra.eas.projectId` dans `app.json`.
   - `eas build --platform ios --profile production` : EAS se connecte au compte Apple et crée les certificats et la clé push.
   - `eas submit --platform ios` : envoi sur TestFlight.
   - Ces commandes demandent un compte Expo et la connexion Apple de l'utilisateur. Elles se lancent depuis son ordinateur, ou depuis une session où il peut saisir ses identifiants.

## 6 bis. Build : décision prise
- Compilation **depuis l'ordinateur de l'utilisateur** : l'environnement cloud de Claude bloque api.expo.dev, et la connexion Apple est interactive.
- Commandes données : `git clone`, puis `git checkout claude/intelligent-keller-w6pvrf`, `npm install`, `eas login`, `eas init`, `eas build --platform ios --profile production`, et enfin `eas submit --platform ios`.
- Le profil « development » demanderait `expo-dev-client`, qui n'est pas installé. On passe donc directement par **production + TestFlight**.
- **En attente** : le project ID EAS, à ajouter dans `app.json` → `extra.eas.projectId` ; savoir si l'utilisateur est sur Mac ou PC ; les éventuelles erreurs de build.

## 6 ter. TestFlight (objectif de l'utilisateur)
- L'utilisateur veut **TestFlight**, jamais Expo Go. Il a été clarifié que EAS sert seulement à **fabriquer et envoyer** l'app à Apple.
- Parcours :
  1. `eas build` puis `eas submit`.
  2. App Store Connect → TestFlight : l'utilisateur s'ajoute en testeur interne (sans validation Apple).
  3. Groupe externe avec **lien public** pour ses proches (vérification Apple sous 24 h environ).
- La vérification Apple demandera un **compte de démonstration**, à créer dans Supabase avec une entreprise exemple.
- **Le premier build doit être fait par l'utilisateur sur son ordinateur** : connexion Apple avec double authentification, et réseau Expo bloqué côté Claude.
- Ensuite, Claude peut faire les builds et envois suivants depuis le cloud, si l'utilisateur fournit un jeton Expo (formulaire sécurisé `request_credential`, hôte api.expo.dev) et autorise les hôtes Expo dans l'environnement.
- L'utilisateur est sur **PC (Windows)**. Testeur interne déjà ajouté dans TestFlight (« Aucun build disponible » pour l'instant).
- Instructions données pour Windows : installer Node LTS et Git, puis dans l'Invite de commandes (cmd, pas PowerShell à cause du blocage des scripts) :
  `git clone` → `cd relio` → `git checkout claude/intelligent-keller-w6pvrf` → `npm install` → `npx eas-cli@latest login` → `npx eas-cli@latest init` → `npx eas-cli@latest build --platform ios --profile production --auto-submit`.
- Version simplifiée donnée ensuite (l'utilisateur trouvait trop d'étapes) : installer Node, télécharger le ZIP de la branche, `cmd` dans le dossier, `npm install` puis `npx eas-cli build -p ios --profile production --auto-submit` (la connexion Expo et la création du projet sont demandées automatiquement). Pas de fichier .ipa à importer à la main : sans Mac, EAS compile et envoie à Apple.
- ✅ **21/12/2026 : premier build lancé avec succès** depuis le PC de l'utilisateur (dossier ZIP + `git init` automatique, **pas** un clone Git du dépôt).
  - Compte Expo : `yotam27`. Projet EAS ID : `48a67e0d-a5fa-41b0-b32d-4dd9d053e2a8`. ASC App ID : `6850328617`.
  - Identifiants créés et stockés chez Expo : certificat de distribution, profil (expire le 21/12/2027), clé Push, clé API App Store Connect (`3AK5W9KAFS`).
  - Build 1.0.0 (2) avec envoi auto sur TestFlight programmé.
  - `app.json` (owner + projectId) et `eas.json` (submit ascAppId + appleTeamId) mis à jour dans le dépôt.
  - Erreur rencontrée avant : « Authentication with Apple Developer Portal failed… Received undefined » (bug Expo/Apple passager), résolue en relançant.
- ✅ **Build terminé et envoyé à App Store Connect** (traitement Apple puis TestFlight : https://appstoreconnect.apple.com/apps/6850328617/testflight/ios).
- À savoir pour les premiers tests : l'inscription envoie un e-mail de confirmation Supabase. Le lien redirige vers l'URL du site par défaut (localhost) et affiche une page d'erreur, mais le compte est bien confirmé : revenir dans l'app → « J'ai déjà un compte ». À corriger plus tard (Site URL / redirect `relio://` dans Supabase Auth, ou SMTP perso : l'envoi intégré de Supabase est limité à quelques e-mails par heure).
- Ancienne attente (résolue) : l'ID de projet EAS (affiché par `eas init`, à mettre dans `app.json` `extra.eas.projectId`) et le résultat du build.

## 6 quater. Retours de l'utilisateur après test (liste en cours, à implémenter ensemble)
1. Interface trop fade et trop noire : il faut plus de couleur et de vie.

## 7. Prochaines étapes (ordre conseillé)
1. Finir l'identifiant et la fiche app sur Apple. Confirmer le bundle ID final.
2. Créer le compte Expo, lancer `eas init`, puis le premier build iOS de développement, ensuite la production.
3. Déployer la fonction push et créer les webhooks Supabase.
4. Tester sur iPhone avec 2 comptes : synchronisation temps réel, vocal, photos, notifications.
5. Plus tard : vrais paiements (StoreKit ou RevenueCat, avec un webhook serveur qui met à jour `companies`), prix définitifs, icône et écran de lancement Relio.

## 8. Commandes utiles
```bash
npm install
npm run typecheck && npm test && npm run test:db
EXPO_OFFLINE=1 npx expo install <paquet>   # api.expo.dev bloqué dans l'environnement cloud de Claude
```
