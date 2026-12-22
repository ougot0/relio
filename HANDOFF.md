# Relio — dossier de passation (à donner à une nouvelle session Claude Code)

> Mis à jour à la fin de chaque tâche. Pour reprendre : ouvrir une nouvelle discussion dans ce dépôt,
> donner ce fichier et dire « lis HANDOFF.md et continue ».
> Dernière mise à jour : 21/12/2026 (discussion Site web : voir section 9).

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

## 6 quater. Retours de test (21/12/2026) et version 2

Retours de l'utilisateur après le premier test sur iPhone, et ce qui a été fait :

| # | Retour | État |
|---|---|---|
| 1 | Interface trop fade, trop noire, bleu fade. Veut **classique, très élégant, raffiné, pas plein de couleurs** | ✅ Nouveau thème `src/theme.ts` : noir d'encre + ivoire + touche champagne (`gold`), titres en serif (Georgia), plus de bleu. Écran de bienvenue refait avec le logo. |
| 2 | Logo fourni (R blanc dans carré noir arrondi + « Relio ») | ✅ `assets/icon.png` (icône app), `assets/splash-icon.png` (démarrage, fond blanc), `assets/logo-mark.png` (dans l'app), `assets/logo-full.png` (original). |
| 3 | Messages vocaux ne marchent pas | ✅ (à confirmer sur iPhone) lecture en mode silencieux + haut-parleur (`setAudioModeAsync`), fichier téléchargé avant lecture (`downloadFirst`). L'enregistrement et l'envoi fonctionnaient (fichier m4a bien en base). |
| 4 | Notification sur le téléphone pour chaque message/photo du canal | ✅ **En ligne côté serveur, sans nouveau build** : fonction Edge `notify` déployée (verify_jwt off) + triggers `pg_net` (migration `20261221000200_push.sql`). Secret partagé généré dans la base (`private.settings`), vérifié via `notify_secret_ok()` (service_role). Testé : réponse 200. |
| 5 | Adapter pour iPad et Mac | ✅ `supportsTablet: true`, orientation libre, contenu centré largeur max 760 (`MAX_WIDTH`). Mac : l'app iPad tourne sur les Mac Apple Silicon (à laisser activé dans App Store Connect). |
| 6 | Abonnements : ne pas activer (app de test), essai **30 jours** | ✅ `TRIAL_DAYS = 30`, défaut SQL 30 jours, entreprise existante prolongée (migration `20261221000300_v2.sql`). |
| 7 | Membres : le dirigeant apparaît « Sans nom », impossible de modifier | ✅ Le nom/prénom/photo du dirigeant est demandé à la création de l'entreprise ; sa propre carte dans Membres ouvre l'édition du profil. |
| 8 | Logo/photo de l'entreprise en haut à gauche de l'Accueil | ✅ Logo + nom en haut à gauche ; un dirigeant le touche pour modifier l'entreprise. |
| 9 | Métiers non modifiables après création | ✅ Déjà possible (Profil › Entreprise et métiers), rendu visible : accès depuis le logo de l'Accueil + indication à la création. |
| 10 | Bibliothèque : pouvoir ajouter ses propres catégories | ✅ Table `library_categories` (RLS, temps réel) ; bouton « Nouvelle catégorie », renommer/supprimer (suppression seulement si vide). Clé des fiches : `c_<id>`. |
| 11 | Code d'invitation « révoqué ou plus valable » alors qu'il venait d'être créé | ✅ Codes tolérants : tirets, espaces, minuscules ignorés. (Le 2e compte a finalement rejoint.) Rappel : la durée de validité ne concerne que le code, pas l'employé. |
| 12 | Lien de confirmation d'e-mail → « site inaccessible » | ⏳ À régler dans Supabase : Authentication › URL Configuration › Site URL = `relio://` (le compte est confirmé quand même). |
| 13 | Connecter l'app à Claude pour qu'il crée des recettes | 💡 Idée notée, pas encore faite. Deux pistes : (a) bouton « Importer avec l'IA » dans l'app (coller une recette → fiche structurée, clé API Anthropic côté serveur, coût à l'usage) ; (b) connecteur Claude (serveur MCP) pour que Claude crée les fiches depuis claude.ai. |
| 14 | TestFlight lien public : « Ce programme bêta n'accepte plus de testeurs » | ⏳ Normal tant que le build n'est pas ajouté au groupe externe et validé par Apple (Beta App Review, demande un compte démo). |

**Pour que les changements de l'app (1, 2, 3, 5, 7, 8, 9, 10) arrivent sur l'iPhone : nouveau build.** Le dossier de l'utilisateur est un ZIP (pas un clone Git) : retélécharger le ZIP de la branche, `npm install`, puis `npx eas-cli build -p ios --profile production --auto-submit` (identifiants déjà enregistrés chez Expo).

Vérifications v2 : typecheck OK, 6 tests unitaires OK, tests base de données OK (nouveaux : code sans tiret/espaces, isolation des catégories), bundle iOS exporté.


### Suite des retours (même jour)
| # | Retour | État |
|---|---|---|
| 15 | Exporter les recettes/fiches en **PDF**, avec en-tête discret mais visible : nom + logo de l'entreprise | ✅ `src/lib/pdf.ts` (expo-print + expo-sharing) : bouton « PDF » sur chaque fiche, feuille de partage iOS (enregistrer, imprimer, envoyer). Logo et photos intégrés en base64. **Nouveaux modules natifs → nécessite un build.** |
| 16 | « Pas de bouton modification » sur les recettes | ✅ Gros bouton « Modifier » sur la fiche (avant : petite icône dans l'en-tête). |
| 17 | Afficher « la recette a été modifiée par X » | ✅ Bandeau en haut de la fiche « Modifiée par X · date · version · voir l'historique » ; liste : « Modifiée/Créée par X ». |
| 18 | **Connecteur Claude** : un ami ajoute Relio comme connecteur dans son Claude et lui donne un accès large | ✅ Serveur MCP déployé : fonction Edge `mcp` (`supabase/functions/mcp`, verify_jwt off, catalogue des catégories dans `catalog.ts` généré depuis `src/trades`). Outils : list_companies, search, list/get/create/update_library_item, create_category, list/create/update_task, list_members, list_channels, read_messages, post_message, create_handover. Tout passe par le jeton de l'utilisateur → RLS (isolation par entreprise + autorisations). Testé : métadonnées OK, 401 + `WWW-Authenticate` OK. |

**Connecteur Claude : étapes restantes (côté utilisateur)**
1. Supabase › Authentication › **OAuth Server** : activer, Authorization Path `/oauth/consent`, activer **Dynamic client registration** (aujourd'hui : « OAuth server is disabled »).
2. Héberger la page de consentement (route web `src/app/oauth/consent.tsx`, + `src/app/confirmed.tsx` pour la confirmation d'e-mail) sur **EAS Hosting** : dans le dossier du code, `npx expo export --platform web` puis `npx eas-cli deploy --prod` → URL du type `https://relio.expo.app`.
3. Supabase › Authentication › URL Configuration : **Site URL = cette URL** ; Redirect URLs : ajouter `https://<url>/confirmed` et `relio://`.
4. Donner l'URL à Claude (Claude) pour la mettre dans `eas.json` (`EXPO_PUBLIC_WEB_URL`) → lien de confirmation d'e-mail vers `/confirmed`.
5. Dans Claude (claude.ai) : Paramètres › Connecteurs › Ajouter un connecteur personnalisé › URL `https://gvfmafzxrdugmsffaofe.supabase.co/functions/v1/mcp` → page Relio → se connecter → Autoriser.

Build n°2 (v2) envoyé à TestFlight le 21/12 vers 18:30 par l'utilisateur. Le PDF (modules natifs) et les pages web nécessitent le build suivant.


### Build 1.0.0 (3) sans le design (21/12/2026)
- Cause probable : compilé depuis un ancien ZIP ou un ancien dossier. Sur GitHub, la branche contient bien design + logo (`assets/logo-mark.png`, `src/theme.ts` ivoire).
- Environnement cloud « relio » créé (hôtes api.expo.dev, expo.dev, exp.host). Mais aucun jeton Expo ne peut être enregistré depuis la session : c'est l'utilisateur qui lance le build depuis un ZIP neuf (supprimer l'ancien dossier, vérifier `assets/logo-mark.png`).
- Réglage Supabase OAuth Server expliqué (Enable, Authorization Path `/oauth/consent`, Dynamic Client Registration) ; l'utilisateur le fait lui-même.
- Build **1.0.0 (4)** lancé le 21/12/2026 19:47 depuis F:\relio (disque C: du PC plein → ENOSPC ; cache npm déplacé : `npm config set cache F:\npm-cache`, `set TEMP=F:\` et `set TMP=F:\` à chaque nouvelle fenêtre cmd). Build ID 53262a13-b1fa-4cc1-8cbb-6d27eb60caee : ✅ terminé et envoyé à App Store Connect.
- Reste : `npx expo export --platform web` + `npx eas-cli deploy --prod` (page de connexion Claude), puis Site URL Supabase avec l'adresse obtenue. OAuth Server activé par l'utilisateur (non vérifié d'ici).
- ✅ Pages web en ligne : **https://relio.expo.app** (consentement Claude `/oauth/consent`, `/confirmed`). `EXPO_PUBLIC_WEB_URL` ajouté dans eas.json (pris en compte au prochain build). Reste : Site URL Supabase = https://relio.expo.app + Redirect URLs `https://relio.expo.app/**` et `relio://**`.
- Le site web exporté en local n'avait pas les variables Supabase (« Configuration manquante ») : `src/lib/supabase.ts` a maintenant l'URL et la clé publique en valeur par défaut. Site URL + Redirect URL `https://relio.expo.app/**` réglés par l'utilisateur ; OAuth Server confirmé actif (redirection vers /oauth/consent observée).

### Préparation App Store (21/12/2026)
- Connecteur Claude ✅ fonctionne (l'utilisateur s'est connecté ; les outils Relio sont visibles côté Claude).
- Ajouts pour la validation Apple : **Supprimer mon compte** (Profil ; RPC `delete_my_account`, migration `20261221000400_delete_account.sql`, appliquée en prod ; les auteurs passent à NULL, les entreprises possédées sont supprimées), pages publiques **/privacy** et **/support** (e-mail de contact studioyotam@gmail.com, dans `src/lib/legal.ts`), ligne « Abonnement » masquée du Profil (abonnements non actifs, éviter un refus 3.1.1).
- À faire par l'utilisateur : redéployer le site (`npx expo export --platform web --clear` puis `npx eas-cli deploy --prod`), build 5, puis remplir la fiche App Store Connect (textes fournis dans la conversation) et soumettre.
- Captures App Store générées depuis les captures du compte démo (studioyotam+demo@gmail.com, entreprise « Pâtisserie Démo ») : `store/screenshots/iphone-6.9-*.png` (1320×2868) et `ipad-13-*.png` (2064×2752, cadre iPhone : risque de remarque Apple 2.3.3, idéalement remplacer par de vraies captures iPad).


## 6 sexies. Version 1.1.0 : « maximum de fonctionnalités » (21/12/2026)
Demande : après l'envoi de la 1.0 à Apple, ajouter un maximum de fonctionnalités utiles aux entreprises (y compris intégrations externes), plus un kit vidéo pub pour ChatGPT.
- **Kit vidéo pub** : `store/ad-kit/` (PROMPT.md + captures + logo), zippé dans `store/relio-pub-video.zip` (envoyé).
- **Recherche** : apps HACCP du marché (Octopus, Komia, ePackPro, Secureat) → relevés de température avec alertes, plans de nettoyage, traçabilité/DLC, planning.
- **Module Opérations** (Accueil › Opérations, `src/app/ops/`), migration `20261221000500_ops.sql` (appliquée en prod), tests RLS ajoutés :
  - Températures : équipements (froid 0..4, congélation -30..-18, chaud 63..100), relevés, alerte push aux responsables hors plage, export CSV.
  - Check-lists : quotidiennes/hebdo/mensuelles, qui a coché et quand, modèles Ouverture / Fermeture / Nettoyage.
  - DLC / traçabilité : produits, lot, origine, DLC (raccourcis J+1..J+7), statuts consommé/jeté, export CSV.
  - Planning : services par semaine, heures de la semaine, notification au membre, **synchro calendrier** (iPhone `webcal:` ou Google Agenda par URL) via la fonction Edge `calendar` (ICS, jeton privé par utilisateur, verify_jwt off).
  - Nouvelle permission `ops_manage` (responsable par défaut) ; miroir dans `src/lib/permissions.ts`.
- **Fiches** : section Allergènes (14 allergènes UE, aussi dans le PDF), multiplicateur de portions ×0,5/×1/×2/×3, champs Adresse → Plans, Téléphone → appel, e-mail → mail. Champ Téléphone ajouté aux fiches d'intervention.
- **Connecteur Claude** (fonction `mcp` v2, version 1.1.0) : outils list_equipments, list_temperatures, record_temperature, list_checklists, list_products, add_product, list_shifts, create_shift + allergènes. Catalogue régénéré par `npx tsx scripts/gen-mcp-catalog.ts`.
- `app.json` version → **1.1.0** (la 1.0 est en vérification Apple).
- **À faire par l'utilisateur** : nouveau build (ZIP frais sur F:, `npm install`, `npx eas-cli build -p ios --profile production --auto-submit`) puis redéployer le site (`npx expo export --platform web --clear` + `npx eas-cli deploy --prod`).


## 6 septies. Stock, RH, emojis et icônes pâtisserie (21/12/2026, toujours v1.1.0)
Demandes : « partie stock très développée » (nom, quantité en stock, quantité à recommander, tarif facultatif, kilos), « développe beaucoup plus », emojis couleur pour recettes et stock (100 à 200), plus de pâtisserie (crèmes noisette/vanille, ganaches…), photo de tous les emojis.
- **Stock** (`src/app/stock/`, migrations `20261221000600_stock_rh.sql`, `…0700_stock_emoji.sql`, `…0800_icon_length.sql`, appliquées en prod) :
  - Produits : nom, emoji/icône, catégorie, unité (kg par défaut, g, L, cl, ml, pièce, carton…), quantité en stock, seuil d'alerte, stock idéal, prix facultatif, fournisseur, emplacement, code-barres.
  - Quantité à recommander = stock idéal − stock (sinon 2 × seuil − stock sous le seuil). Valeur du stock. Alerte push « Stock bas » aux responsables (trigger).
  - Mouvements entrée / sortie / perte / inventaire avec historique (qui, quand, avant → après) ; la quantité n'est jamais modifiée directement.
  - Inventaire (saisie des quantités comptées), liste de commande par fournisseur envoyée par e-mail, SMS ou WhatsApp (feuille de partage), bons de commande avec réception (RPC `receive_purchase_order`, ajoute au stock), fournisseurs (appel, e-mail), export CSV.
- **RH** (`src/app/rh/`) : pointage arrivée/départ à l'heure du serveur, heures de la semaine, présents maintenant, export CSV paie ; congés/absences (demande, validation responsable, notifications).
- **Coût de revient** des recettes calculé avec les prix du stock (conversion g/kg, cl/L, pièce), affiché sous les quantités.
- **Emojis** : `src/lib/emoji.ts` (198 emojis couleur, 10 familles, suggestion automatique d'après le nom). **Icônes pâtisserie Relio** : `src/lib/pastryIcons.ts`, 111 icônes SVG dessinées (crèmes ×21, ganaches/pralinés ×19, macarons ×12, éclairs/choux ×14, tartes ×10, entremets ×16, petits gâteaux/viennoiseries ×12, confiserie ×7), stockées « rl:<id> », rendues avec `react-native-svg` (nouveau paquet natif). Choix via `EmojiPicker` dans fiches et produits. Planches : `store/emojis-relio.png`, `store/icones-patisserie-relio.png`.
- Permissions : configuration stock/fournisseurs/commandes/validation congés = `ops_manage` ; tout membre enregistre des mouvements et pointe.
- Connecteur Claude v1.2.0 : + list_stock, add_stock_item, stock_movement, list_suppliers.
- Tests : RLS (stock, commandes, pointage, congés, isolation B) + unitaires (stock, conversions, emojis, icônes). Tout passe.
- **À faire par l'utilisateur** : nouveau build (react-native-svg ajouté → build obligatoire) + redéploiement du site.

## 6 octies. Heures sup (21/12/2026, toujours v1.1.0)
- Demande : chacun note ses heures sup ; chaque mois le patron reçoit un message ; un endroit « Heures sup » montre toutes les heures avec dates, par employé.
- Table `overtime_entries` (migration `20261221000900_overtime.sql`, appliquée en prod sous le nom `overtime`) : date, heures (0–24), note, statut à valider / validée / refusée. RLS : chacun voit les siennes, `ops_manage` (dirigeant + responsable) voit tout, valide/refuse ; l'employé peut supprimer tant que c'est « à valider ».
- Récap mensuel : `private.overtime_monthly_digest()` → notification + push « Heures sup de <mois> » aux dirigeants/responsables. **pg_cron installé en prod**, job `relio-overtime-monthly` le 1er du mois à 7 h UTC.
- Écran `src/app/rh/heures-sup.tsx` (Accueil → Heures sup, et Opérations → Équipe) : navigation par mois, totaux, ajout rapide (0,5/1/1,5/2/3 h), vue Équipe (à valider, total par employé dépliable avec chaque date), export CSV. Notification kind `overtime` → cet écran.
- Correctif au passage : affichage des nombres dans les notifications « Stock bas » (`trim_scale`), appliqué en prod.
- Pas d'outil Claude (MCP) pour les heures sup pour l'instant.
- Nouveau build nécessaire (déjà obligatoire à cause de react-native-svg).

## 6 nonies. Site internet : deuxième discussion Claude Code (21/12/2026)
- Demande : un site avec TOUT ce que contient l'app, et que chaque modification faite dans la discussion « App » arrive dans la discussion « Site ».
- Prompt prêt à coller : `docs/PROMPT_SITE_WEB.md`.
- Choix : **même code Expo** (cible web, react-native-web), pas de site séparé, donc une modification de l'app arrive automatiquement sur le site. Même Supabase, donc mêmes données en temps réel.
- Les deux discussions travaillent sur la même branche `claude/intelligent-keller-w6pvrf` : `git pull --no-rebase` avant chaque tâche et avant push, pas de `--force`. Règle ajoutée dans CLAUDE.md.
- La discussion Site doit créer une GitHub Action qui met relio.expo.app en ligne à chaque push. Identifiant nécessaire : secret GitHub `EXPO_TOKEN`, que l'utilisateur crée sur expo.dev.

## 6 decies. Commandes clients, lecture obligatoire, tableau de bord (21/12/2026, toujours v1.1.0)
- Demande : « continue à rechercher des trucs à ajouter ».
- **Commandes clients** (`customer_orders`, migration `20261221001000_orders_reads.sql`, appliquée en prod sous le nom `orders_reads`). Servent aux gâteaux sur commande, au traiteur et aux interventions de plombier.
  - Contenu : client, téléphone, adresse, date/heure, lignes (quantité, prix facultatif), total auto, acompte, reste à payer, note, responsable.
  - Statuts : à préparer, prête, livrée, annulée.
  - **Signature du client au doigt** (`src/components/SignaturePad.tsx`) : chemin SVG en repère 1000×400, stocké en texte.
  - « Prête » propose un SMS pré-rédigé au client (`readySms`). Appeler, SMS et itinéraire en un geste.
  - Notification au responsable assigné (kind `order`). Rappel chaque soir à 16 h UTC des commandes du lendemain : `private.orders_reminder()`, job pg_cron `relio-orders-reminder`.
  - RLS : tous les membres lisent, créent et modifient ; suppression par l'auteur ou `ops_manage`.
  - Écrans `src/app/orders/` (liste par jour, édition, détail), helpers `src/lib/orders.ts`.
- **Lecture obligatoire** (`mandatory_reads`, `library_acks`) :
  - un responsable (`ops_manage`) rend une fiche obligatoire avec l'icône mégaphone, et toute l'équipe est notifiée ;
  - chacun confirme « J'ai lu et compris » ; la confirmation est liée à la **version** de la fiche, donc une modification redemande la lecture ;
  - le responsable voit « Lu et compris : X/Y » et qui manque ;
  - l'Accueil affiche « À lire obligatoirement ».
- **Tableau de bord dirigeant/responsable** sur l'Accueil : commandes du jour, à valider (congés + heures sup), stock bas, tâches en retard.
- Tests DB ajoutés (isolation, droits, notifications, rappel) et tests unitaires.
- Pas encore d'outils Claude (MCP) pour les commandes.
- À adapter pour le web (discussion Site) : DateTimePicker dans `orders/edit.tsx`, Modal de signature (PanResponder, qui doit marcher à la souris).

## 6 undecies. Commandes simplifiées et style plus clair (21/12/2026, toujours v1.1.0)
- **Demande** : « faut pas que tout soit obligatoire ». Une commande = la date, pour qui et une description (ex. « gâteau mangue passion, 8-10 personnes »).
- **Migration** `20261221001100_orders_simple.sql`, appliquée en prod sous le nom `orders_simple` :
  - `client_name` peut être vide ;
  - nouvelles colonnes `description` (≤1000) et `servings` (≤30).
- **Formulaire** `orders/edit.tsx` :
  - champs visibles : Pour le, Pour qui ?, Description, et des boutons pour le nombre de personnes (2-4 … 20+ pers.) ;
  - le reste est rangé dans « Plus de détails (facultatif) » : téléphone, adresse, prix, acompte, note, qui s'en occupe ;
  - il n'y a plus d'éditeur de lignes (les anciennes lignes restent affichées).
- `orderTitle` / `orderSummary` dans `src/lib/orders.ts`.
- **Style plus clair et sobre**, mode clair seulement (`src/theme.ts`) :
  - fond sable `#F4EFE7`, cartes crème `#FBF9F5`, texte brun encre `#2F2A24` ;
  - boutons principaux brun doux `#5A4D40` au lieu du noir, champagne `#B0916A` ;
  - boutons arrondis en pilule, cartes plus arrondies, intitulés de section en champagne, icônes de ligne rondes.
  - Captures : `store/style-clair-*.png`.

## 6 duodecies. Apparence au choix et Programme (21/12/2026, toujours v1.1.0)
- **Apparence** : Profil → Apparence propose Automatique, Clair ou Sombre.
  - Le choix est enregistré sur l'appareil (AsyncStorage `relio.theme`), et `Appearance.setColorScheme` est appliqué pour les composants natifs.
  - Code : `useThemePref` / `setThemePref` dans `src/theme.ts`.
- **Programme** (`src/app/program.tsx`, Accueil → Programme) : ce qu'il y a à faire tel jour, en texte libre (ex. « Crémeux passion Yotam »).
  - **Mentions sans @** : dès qu'on tape le début d'un prénom ou d'un nom, Relio propose les membres. En touchant une suggestion, le prénom est complété. Les prénoms écrits en entier sont aussi détectés.
  - Code des mentions : `src/lib/mentions.ts`.
  - Cocher fait / pas fait, reporter au lendemain, supprimer (auteur ou `ops_manage`), filtre « Moi ».
  - **Vue semaine du lundi au dimanche** (demande de l'utilisateur) : flèches de semaine, 7 pastilles Lun…Dim avec date et point s'il reste à faire. Le jour choisi (demain par défaut) reçoit les ajouts. En dessous, toute la semaine est listée jour par jour. Helpers `monday` / `addDays` dans `src/lib/ops.ts`.
  - Les membres cités sont notifiés (kind `program`).
  - Table `program_items`, migration `20261221001200_program.sql` appliquée en prod sous le nom `program` ; le trigger ne garde que les membres de l'entreprise dans `assignees`.

## 6 terdecies. Onglet Cuissons (21/12/2026, toujours v1.1.0)
- Demande : « un onglet cuisson avec toutes les cuissons, ça suffit ».
- Nouvelle catégorie de bibliothèque `cuissons`, partagée par pâtissier et cuisinier, absente chez le plombier :
  - champs : Température, Durée, Four, Température à cœur, Repère ;
  - sections : texte, champs, étapes, photos.
- Dans la liste, chaque cuisson affiche « température · durée ».
- Le bouton « Ajouter les cuissons courantes » apparaît si la catégorie est vide et si l'utilisateur a `library_edit`. Il ajoute 22 cuissons pâtisserie et/ou 13 cuisine selon les métiers (`src/lib/cuissons.ts`, valeurs indicatives). Ce sont des fiches normales : historique, recherche, modifiables.
- `supabase/functions/mcp/catalog.ts` a été régénéré, mais il **n'est pas redéployé** : le connecteur Claude ne connaît pas encore la clé `cuissons`. À redéployer avec la fonction `mcp` à la prochaine occasion.

## 6 quattuordecies. 30 nouveaux métiers (33 au total)
- `src/trades/index.ts` : 33 métiers regroupés en 4 familles (alimentation, beauté, bâtiment, services), chacun avec emoji, icône et catégories adaptées. Helpers : `tradesOf`, `hasFood`, `familiesOf`, `categoriesFor` (catégories mutualisées sans doublon). Un métier peut avoir `cuissons: ['patisserie'|'cuisine']`, qui sert au bouton « Ajouter les cuissons courantes ».
- `src/trades/categories.ts` : 56 catégories, dont environ 40 nouvelles (coiffure, formules couleur, protocoles de soins, végétaux, schémas électriques, normes, chantiers, véhicules, chambres, merchandising, bénéficiaires…).
- `TradePicker` : recherche, groupes par famille, pastilles avec emoji.
- Emojis : `src/lib/emoji.ts` passe à 335 emojis, dont 9 nouveaux groupes (beauté, tatouage, fleurs et jardin, bâtiment, auto, hôtel, nettoyage, commerce et mode, aide à domicile) et environ 150 mots-clés en plus. `emojiGroupsFor(familles)` met en premier les groupes du métier de l'entreprise. Les icônes pâtisserie Relio passent en dernier si l'entreprise n'a aucun métier alimentaire.
- Le hub Opérations utilise `hasFood`, qui couvre les 13 métiers alimentaires, au lieu de pâtissier et cuisinier codés en dur.
- SQL : migration `20261221001300_trades.sql` (appliquée en prod sous le nom `trades`). `sync_trade_channels()` contient les libellés de canal des 33 métiers. Un test base de données vérifie les canaux « Électricité » et « Interventions à domicile ».
- Catalogue MCP régénéré, mais pas redéployé.

## 6 quindecies. Connexion avec Apple et Google
- Écran `(auth)/auth.tsx` : `SocialButtons` affiche « Continuer avec Apple » (en premier, comme Apple l'exige), puis « Continuer avec Google », puis « ou avec votre e-mail ». Capture : `store/connexion-google-apple.png`.
- `src/lib/socialAuth.ts` :
  - **Apple sur iPhone** : connexion native avec `expo-apple-authentication`, un nonce en SHA-256 (`expo-crypto`), puis `signInWithIdToken`. Comme Apple ne donne le nom qu'une seule fois, il est copié dans le profil s'il est vide.
  - **Google** (et Apple sur le web) : `signInWithOAuth`. Sur iPhone, `expo-web-browser` ouvre `openAuthSessionAsync` avec un retour vers `relio://auth-callback`. Sur le web, le retour se fait vers `/auth-callback`.
- `src/lib/authUrl.ts` lit les jetons (après #) ou le code PKCE d'une URL de retour ; il est testé.
- Route publique `src/app/auth-callback.tsx`, ajoutée à la liste publique du Gate et à `webTitle`.
- Sur le web, Apple est caché tant que `EXPO_PUBLIC_APPLE_WEB=1` n'est pas défini (il faut alors un Services ID et une clé .p8).
- `app.json` : `ios.usesAppleSignIn: true` et les plugins `expo-apple-authentication` et `expo-web-browser`. **Nouveau build iPhone obligatoire.** EAS synchronise tout seul la capacité « Sign in with Apple » de l'App ID.
- SQL : migration `20261221001400_social_login.sql` (appliquée en prod sous le nom `social_login`). `handle_new_user()` remplit le prénom et le nom à partir de `full_name`, `name`, `given_name` ou `family_name`. Un test base de données le vérifie.
- **À faire par l'utilisateur, dans le tableau de bord Supabase** (les secrets ne passent jamais par le chat) :
  1. Authentication → Sign In / Providers → **Apple** : activer, puis mettre `fr.relioapp.ios` dans « Client IDs ». Aucune clé secrète n'est nécessaire pour la connexion native sur iPhone.
  2. Google Cloud Console → créer un ID client OAuth de type « Application Web », avec l'URI de redirection `https://gvfmafzxrdugmsffaofe.supabase.co/auth/v1/callback`. Supabase → Providers → **Google** : activer, puis coller l'ID client et le code secret.
  3. Authentication → URL Configuration → Redirect URLs : ajouter `relio://auth-callback` et `https://relio.expo.app/auth-callback`.
- **Fait par l'utilisateur le 21/12/2026** :
  - écran de consentement Google ;
  - ID client « Application Web » nommé « Relio », créé dans le projet Google Cloud « SimpleCommerce » ;
  - Google et Apple activés dans Supabase (vérifié par `/auth/v1/settings`) ;
  - `relio://auth-callback` ajouté aux Redirect URLs, `https://relio.expo.app/**` y était déjà.
- **Vérifié sur le site en ligne** (Playwright) : le bouton Google ouvre `accounts.google.com` avec le bon ID client et le retour vers Supabase. La connexion complète avec un vrai compte reste à faire par l'utilisateur. Apple sur iPhone reste à tester après le build dans `F:\relio9`.
- **Build 1.1.0 envoyé à TestFlight le 21/12/2026 vers 23 h**, avec métiers, connexion Google/Apple, programme, cuissons, commandes et style clair. Il a été compilé depuis `F:\relio\relio`, à partir du zip `relio-build.zip` (`git archive`) envoyé à l'utilisateur, au lieu de curl. Attention : le zip contient un dossier `relio/`, donc on obtient `F:\relio\relio` si on l'extrait dans `F:\relio`.
- Google affiche « continuer vers gvfmafzxrdugmsffaofe.supabase.co ». Pour afficher « Relio », il faudrait un domaine personnalisé Supabase (payant).
- L'environnement cloud « relio » autorise maintenant `relio.expo.app`, pour les tests du site.
- Si un fournisseur n'est pas encore activé, l'app affiche « Cette méthode de connexion n'est pas encore activée. Utilisez votre e-mail. »

## 6 sedecies. Apple : demande d'informations (règle 2.1) et modération (règle 1.2)
- Le 22/12/2026, Apple a demandé, pour la version 1.0 : une vidéo de l'app sur iPhone, la description de l'app, les accès, les services externes, les différences régionales, le secteur réglementé et les achats intégrés. Apple cite aussi les mécanismes de signalement et de blocage, obligatoires dans une app où les utilisateurs publient du contenu.
- **Modération ajoutée** :
  - migration `20261221001500_moderation.sql`, appliquée en prod sous le nom `moderation` ;
  - table `content_reports` : l'extrait et l'auteur sont remplis par trigger, le dirigeant et les responsables sont notifiés (kind `report`), seuls eux peuvent changer le statut ;
  - table `user_blocks` : la politique `messages_read` masque côté serveur les messages des membres bloqués ;
  - `messages_delete` : le dirigeant et les responsables (`is_moderator()`) peuvent supprimer un message ;
  - tests base de données ajoutés.
- **App** :
  - appui long sur un message → Signaler (motif) / Bloquer X / Supprimer (pour l'auteur ou un modérateur) ;
  - écrans `admin/reports.tsx` (Profil → Messages signalés) et `blocked.tsx` (Profil → Membres bloqués) ;
  - section « Règles d'utilisation » dans la politique de confidentialité, et une ligne d'acceptation des règles sur l'écran de connexion.
- **Compte démo en prod** :
  - `demo@relio.app` (dirigeant de « Pâtisserie Démo »), avec des messages, une recette, une procédure, des tâches et le programme ;
  - un 2e membre, `equipe.demo@relio.app` (Lucas Martin, mot de passe aléatoire inconnu), pour pouvoir signaler et bloquer ;
  - le mot de passe démo a été donné dans la discussion, il n'est pas dans le dépôt ;
  - une ancienne « Pâtisserie Démo » (`studioyotam+demo`) existe aussi.
- Réponse à Apple prête en anglais : `store/APP_REVIEW_REPLY.md`.
- **Plan** : nouveau build 1.1.0 → renommer la version App Store « 1.0 » en « 1.1.0 » et choisir ce build → vidéo sur iPhone avec ce build → répondre à Apple avec la vidéo, puis remplir les Remarques et les identifiants démo dans « Informations de vérification ».

## 6 septendecies. Build iPhone sans PC (GitHub Actions)
- `.github/workflows/ios-build.yml` : lance `eas build -p ios --profile production --non-interactive --auto-submit --no-wait` avec le secret `EXPO_TOKEN`, celui du site.
- Il se déclenche à la main depuis l'onglet Actions de GitHub (aussi depuis le téléphone), ou à chaque push dont le message de commit contient **`[ios]`**. Claude peut donc lancer un build en poussant un commit `[ios]`.
- Pour suivre : https://expo.dev/accounts/yotam27/projects/relio/builds ; ensuite l'app arrive dans TestFlight.
- L'envoi non interactif suppose que la clé App Store Connect est stockée chez EAS (créée lors des envois précédents). Si l'envoi échoue, il faut lancer une fois `npx eas-cli submit -p ios` sur le PC.


## 6 octodecies. Scan photo du stock (22/12/2026)
- Demande : « ça scanne la photo et ça voit tous les produits et les quantités… et que ça ajoute au stock ».
- Stock → « Scanner une livraison » (responsables, permission `ops_manage`) → écran `src/app/stock/scan.tsx` :
  photo (appareil ou galerie, marche aussi sur le web), redimensionnée à 1568 px (expo-image-manipulator, **nouveau module natif → nouveau build requis**),
  liste modifiable (nom, quantité, unité, prix facultatif, case à cocher, « Ajouter à <article existant> » ou « Nouveau produit »),
  puis « Ajouter au stock » : crée les nouveaux articles, ajoute un mouvement « entrée » (note « Scan photo »), renseigne le prix s'il manquait.
- Logique pure testée : `src/lib/stockScan.ts` (`matchItem`, `toScanLines`), tests `__tests__/stockScan.test.ts`.
- Serveur : Edge Function `scan-stock` (`supabase/functions/scan-stock/index.ts`, déployée, verify_jwt) : vérifie `has_perm(ops_manage)` avec le JWT de l'utilisateur,
  envoie la photo + la liste des articles existants à l'API Claude (modèle `claude-opus-5-6`, sortie JSON imposée par schéma, repli serveur `fallbacks: default`).
- **À faire par l'utilisateur (clé payante, jamais dans la discussion)** : créer une clé API sur https://platform.claude.com (Settings → API keys, ajouter un moyen de paiement),
  puis Supabase → Edge Functions → Secrets → ajouter `ANTHROPIC_API_KEY`. Sans clé, l'app affiche « Le scan photo n'est pas encore activé ». Vérifié : la fonction répond bien `not_configured` en prod.
- Coût indicatif : quelques centimes par photo. Opus 5.6 implique une rétention des données de 30 jours chez Anthropic.
- Confidentialité (`privacy.tsx`) et réponse Apple (`store/APP_REVIEW_REPLY.md`, point 4) mentionnent Anthropic.
- Build iPhone : le workflow GitHub `ios-build.yml` du commit 51b436a a réussi (EAS lancé + envoi TestFlight auto). Ce commit contient `[ios]` → nouveau build.

- **22/12/2026 15:27 : renvoyé à Apple.** Version 1.0 renommée 1.1.0, build **1.1.0 (8)** (avec scan photo), compte démo + texte anglais dans « Remarques » et en réponse au message d'Apple ; vidéo envoyée en lien iCloud (le téléversement du fichier bloquait en 5G). État : « En attente de vérification ». Prochaine étape : attendre la réponse d'Apple (24–48 h).

## 6 novodecies. Annuaire de fournisseurs (22/12/2026)
- Demande : liste de fournisseurs par métier avec logo, un fournisseur par produit, bouton Commander qui ouvre l'app (sinon le site) du fournisseur et, si possible, remplit son panier.
- Limite expliquée à l'utilisateur : remplir le panier d'une autre app est impossible sans partenariat/API du fournisseur. Solution : la liste est copiée dans le presse-papier puis l'adresse du fournisseur est ouverte (iOS ouvre l'app si elle gère ce lien, sinon le site).
- `src/lib/supplierCatalog.ts` : ~75 fournisseurs réels (Metro, Promocash, Transgourmet, Sysco, Pomona…, Valrhona, Cacao Barry, Disgroup By'VF, France Boissons, coiffure : Pro-Duo, Gouiran…, bâtiment : Cedeo, Téréva, Rexel, Point.P…, garage, nettoyage, fournitures). `suppliersFor(trades)` trie métier > famille > tous. `safeWebsite` n'accepte que https. Logo = favicon Google (`logoUrl`), initiale si échec (`src/components/SupplierLogo.tsx`).
- Migration `20261222000100_supplier_directory.sql` (appliquée sur Supabase) : `suppliers.website` (https vérifié en SQL) et `suppliers.catalog_key`.
- Écrans : `stock/directory.tsx` (recherche, « Pour mes métiers » / « Tous », Ajouter) ; `stock/suppliers.tsx` (bouton annuaire, champ site web, logos, action « Ouvrir l'app ou le site ») ; `stock/order.tsx` (option « Commander sur X (app ou site) »). Le choix du fournisseur par produit existait déjà (fiche produit).
- Annuaire étendu (~95) avec étiquettes `tags` (Casher, Halal, Bio, Italien, Asiatique, Emballages) et filtres dans `stock/directory.tsx`. Casher : DK Market, Miamland, Houra (les grossistes casher pros ont rarement un site : ajout à la main). Halal : Nasrya. Bio : Relais Vert, Pronatura. Italien : SCAL. Asiatique : Tang Frères, Kawa CHR. Café/sirops : Monin, 1883, Lavazza, illy, Nespresso Pro. Ajout demandé : FoodFlow (foodflow.com, app iOS) et Foodomarket.
- Création du compte : choix facultatif de fournisseurs (`src/components/SupplierPicker.tsx`, 18 premiers de `suppliersFor`), insérés dans `suppliers` après `create_company`.
- Scan photo : le secret ANTHROPIC_API_KEY n'est toujours pas vu par la fonction (réponse not_configured) ; en attente d'une capture de la page des secrets. Nouveaux codes d'erreur bad_key / no_credit (fonction v2 déployée).
- Vérification Apple : tâche planifiée toutes les 2 h (trig_013xTx1YUxse5S8CptioZt2r) avec le Gmail « App » (studioyotam@), notifications push.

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

## 9. Site web (discussion « Site », même code Expo)
Objectif : https://relio.expo.app = toutes les fonctionnalités de l'app, confortable sur ordinateur, tablette et téléphone, synchronisé automatiquement avec l'app (même code, même Supabase).

### Fait (21/12/2026)
- **Audit** : toutes les pages s'ouvraient, mais sur le web `Alert.alert` ne fait rien (react-native-web), `Alert.prompt` et `ActionSheetIOS` n'existent pas, le sélecteur de dates iPhone non plus ; Entrée n'envoyait pas ; pas de mise en page ordinateur.
- **Outils communs (iPhone inchangé)** :
  - `src/lib/dialog.ts` + `src/components/DialogHost.tsx` (monté dans `app/_layout`) : sur le web, `Alert.alert` et `Alert.prompt` sont remplacés automatiquement par une fenêtre maison (Échap = annuler, Entrée = valider). Aucun écran à modifier : **continuer d'utiliser `Alert.alert` / `Alert.prompt` normalement**. `confirm()` disponible (promesse).
  - `showActionSheet()` (même signature que `ActionSheetIOS.showActionSheetWithOptions`) : natif sur iPhone, menu maison ailleurs. **Ne plus importer `ActionSheetIOS` directement.**
  - `src/components/DateField.tsx` / `DateField.web.tsx` : remplace `@react-native-community/datetimepicker` (mêmes props). iPhone = sélecteur natif, web = champ HTML date/heure. **Importer `DateField` au lieu de datetimepicker.**
  - `src/lib/webRecorder.ts` : messages vocaux depuis le navigateur (MediaRecorder), convertis en **WAV 16 kHz** pour être lus aussi sur iPhone (l'iPhone ne lit pas le WebM de Chrome). Testé : enregistrer → envoyer → écouter.
  - `uploadFile` (`src/lib/files.ts`) : sur le web lit les URI `blob:`/`data:` avec `fetch`.
  - `src/lib/fileDrop.ts` : glisser-déposer un fichier sur une conversation (ordinateur).
  - PDF des fiches : sur le web, impression via un cadre invisible (« Enregistrer en PDF » du navigateur) — `printHtmlWeb` dans `src/lib/pdf.ts`.
  - `shareMessage()` (`src/lib/share.ts`) : partage du navigateur, sinon copie dans le presse-papiers (codes d'invitation, bons de commande).
  - Push : désactivé sur le web (il faudrait des clés VAPID, optionnel). Le badge de notifications non lues est en temps réel dans la barre latérale.
- **Ordinateur (≥ 1024 px)** : `src/components/WebShell.tsx` = barre latérale fixe (logo, entreprise, Accueil, Messages, Bibliothèque, Tâches, Stock, Opérations, RH, Recherche, Notifications + badge, Profil, Administration pour dirigeant/responsable) ; la barre d'onglets du bas est masquée. `useDesktop()` pour savoir si on est sur ordinateur. Contenu centré (MAX_WIDTH 760 déjà dans `Screen`).
  - Messagerie en **deux colonnes** (`src/components/ChannelList.tsx`, `(tabs)/messages.tsx`, `channel/[id].tsx`) ; Entrée envoie, Maj+Entrée = retour à la ligne ; bouton « … » sur chaque message (au lieu de l'appui long).
  - Survol (cartes bordées d'or), curseur main, focus clavier visible (CSS dans `public/index.html`), `accessibilityLabel` automatique sur les champs (`Input`) et boutons d'en-tête.
  - Titre d'onglet par page (`src/lib/webTitle.ts` — **ajouter une ligne pour chaque nouvel écran**), page 404 française (`app/+not-found.tsx`), `public/index.html` (lang fr, description, Open Graph `public/og.png`, apple-touch-icon).
- **Mot de passe oublié** (demandé dans la liste ; absent de l'app) : bouton sur « Se connecter » → e-mail Supabase → page `app/reset-password.tsx` (web) pour choisir un nouveau mot de passe. Marche aussi depuis l'iPhone (le lien ouvre le site).
- **Mise en ligne automatique** : `.github/workflows/web-deploy.yml` (push sur `claude/intelligent-keller-w6pvrf` ou lancement manuel) : `npm ci` → typecheck → tests → `expo export --platform web` → `eas-cli deploy --prod`. **Nécessite le secret GitHub `EXPO_TOKEN`** (à créer par l'utilisateur, voir plus bas).
- **Tests du site** : `npm run test:e2e` (Playwright, `e2e/`, `playwright.config.ts`, voir `e2e/README.md`). Parcours entreprise (création + code), employé (rejoindre), synchro temps réel 2 navigateurs (message + fiche), isolation entre entreprises, et chaque écran sans erreur à 390 / 834 / 1440 px. **10/10 réussis.** Comptes de test dédiés créés puis **supprimés** (`e2e/accounts.sql` pour les recréer/supprimer). Reste dans Storage un fichier test orphelin `company-files/65ed95d4…/messages/…wav` (2 s, sans danger ; suppression possible dans Supabase › Storage — impossible en SQL).
- Règle d'or vérifiée : `EXPO_OFFLINE=1 npx expo export --platform ios` OK ; typecheck, 17 tests, tests base OK.

- **Fusion avec la discussion App (21/12/2026)** : nouveaux écrans Commandes clients (`orders/*`, signature `SignaturePad`), Programme (`program.tsx`), Cuissons, apparence clair/sombre : vérifiés sur le web (titres ajoutés, `orders/edit` passé sur `DateField`, signature à la souris OK, tests e2e 10/10 sur la version fusionnée).

### À faire par l'utilisateur
1. **Jeton Expo pour la mise en ligne auto** : expo.dev › Account settings › Access tokens › Create token (nom « github-relio ») → copier. Puis GitHub › dépôt relio › Settings › Secrets and variables › Actions › New repository secret : Name `EXPO_TOKEN`, Secret = le jeton → Add secret. Ensuite GitHub › Actions › « Site web (relio.expo.app) » › Run workflow (ou attendre le prochain push).
2. Supabase › Authentication › URL Configuration : vérifier que `https://relio.expo.app` (Site URL) et `https://relio.expo.app/**` (Redirect URLs) y sont (déjà réglé d'après la section 6 ; non vérifiable d'ici).

### Reste à faire (prochaines tâches Site)
- Bibliothèque en deux colonnes (liste + fiche côte à côte) sur ordinateur.
- Web Push (optionnel, clés VAPID nécessaires) ; aujourd'hui notifications en temps réel dans la page.
- Passer en revue écran par écran les formulaires longs (stock/item, item/edit) sur ordinateur pour l'ergonomie (fonctionnels aujourd'hui).

### Pièges web (pour les deux discussions)
- `Alert.alert` ne fait rien sur react-native-web : c'est corrigé globalement par `lib/dialog.ts`, rien à faire. Mais `ActionSheetIOS`, `Alert.prompt` natif, datetimepicker, `expo-file-system` (`File`), `expo-print`, `Share.share` (sur ordinateur) ne marchent pas sur le web → utiliser `showActionSheet`, `DateField`, `uploadFile`, `shareMessage`, `shareText`.
- Les écrans d'une pile restent montés mais cachés : dans les tests, filtrer `{ visible: true }`.
- Le site est l'export `dist/` (single page) ; `public/` est copié tel quel (index.html sert de modèle).
- Accès réseau de cette session Claude : `gvfmafzxrdugmsffaofe.supabase.co` ajouté aux hôtes autorisés (environnement « relio ») pour tester.
