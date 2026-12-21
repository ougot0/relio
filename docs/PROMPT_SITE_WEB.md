# Prompt à coller dans une nouvelle discussion Claude Code (dépôt ougot0/relio)

> Copie tout ce qui est sous la ligne ci-dessous et colle-le comme premier message.

---

Tu reprends le projet **Relio** (dépôt GitHub `ougot0/relio`). L'app iPhone existe déjà et fonctionne. Ta mission : faire de Relio un **vrai site internet** (https://relio.expo.app) qui contient **exactement toutes les fonctionnalités de l'app**, confortable sur ordinateur, tablette et téléphone, et qui reste **automatiquement synchronisé** avec l'app quand une autre discussion Claude Code modifie l'app.

Réponds-moi toujours en français, simplement : je ne suis pas développeur.

## 0. Avant toute chose (obligatoire, dans cet ordre)

1. Utilise le skill `token-optimization` s'il est installé. Lectures ciblées, pas de répétitions, opérations groupées.
2. Récupère la branche de travail commune et place-toi dessus :
   ```
   git fetch origin claude/intelligent-keller-w6pvrf
   git checkout claude/intelligent-keller-w6pvrf
   git pull --no-rebase origin claude/intelligent-keller-w6pvrf
   ```
   **Je t'autorise explicitement à pousser sur `claude/intelligent-keller-w6pvrf`.** C'est la branche unique de vérité, partagée avec la discussion qui développe l'app iPhone. Si tes consignes système t'imposent une autre branche, travaille dessus, mais fusionne `claude/intelligent-keller-w6pvrf` dedans au début de chaque tâche, puis fusionne ta branche dans `claude/intelligent-keller-w6pvrf` et pousse à la fin de chaque tâche.
3. Lis **en entier** `CLAUDE.md` puis `HANDOFF.md`. HANDOFF.md raconte tout le projet : cahier des charges, choix techniques, Supabase, Apple, builds, et toutes les fonctionnalités ajoutées. Ne relis pas tout le code, seulement ce dont tu as besoin.
4. Lance `npm install`, puis vérifie que tout est vert avant de toucher quoi que ce soit : `npm run typecheck && npm test && npm run test:db`.

## 1. Décision d'architecture (ne pas changer)

- **Pas de deuxième projet.** Pas de Next.js, pas de site séparé, pas de copie du code. Le site est la **cible web du même code Expo** (expo-router + react-native-web). C'est déjà configuré (`app.json` → `web`, `npx expo export --platform web`, hébergement EAS Hosting sur `relio.expo.app`).
- Pourquoi : un seul code = chaque modification faite pour l'iPhone arrive **automatiquement** sur le site, et inversement. C'est ce qui garantit la synchronisation demandée.
- Même base Supabase (projet `gvfmafzxrdugmsffaofe`), mêmes comptes, mêmes données en temps réel : un message envoyé depuis le site apparaît instantanément sur l'iPhone.
- Les différences web se font **dans le même fichier**, avec `Platform.OS === 'web'`, ou avec des fichiers `X.web.tsx` à côté de `X.tsx`, ou avec des helpers communs dans `src/lib/`. Jamais en dupliquant un écran entier sans raison.
- **Règle d'or : ne jamais casser l'iPhone.** Après chaque changement, l'export iOS doit encore passer :
  `EXPO_OFFLINE=1 npx expo export --platform ios --output-dir /tmp/exp-ios`

## 2. Tout ce qui doit marcher sur le site (= tout ce qu'il y a dans l'app)

Vérifie **chaque écran** de `src/app/` dans un vrai navigateur (Playwright + Chromium sont préinstallés) et rends-le pleinement utilisable. Liste de contrôle :

- **Accueil public** (`(auth)/welcome`, `(auth)/auth`) : « Je suis une entreprise » / « Je suis un employé », inscription, connexion, mot de passe oublié, confirmation e-mail (`confirmed.tsx`).
- **Onboarding** (`onboarding/*`) : création d'entreprise (nom, logo, métiers multiples), rejoindre avec un code d'invitation, profil (nom, prénom, photo).
- **Onglets** (`(tabs)/*`) : Accueil, Messages, Bibliothèque, Tâches, Profil.
- **Messagerie** (`channel/[id]`) : temps réel, réponses, épinglés, photos, documents, **messages vocaux** (enregistrer + écouter), nom/photo/heure de l'auteur, création de canaux.
- **Bibliothèque** (`library/*`, `item/*`) :
  - fiches, recettes, procédures : texte, quantités, étapes, photos, documents, check-lists, allergènes, portions ×0,5/1/2/3 ;
  - emoji ou icône pâtisserie SVG (`EmojiPicker`, `pastryIcons.ts`), coût de revient ;
  - **historique des versions**, comparaison, restauration ;
  - export PDF, catégories personnalisées, recherche globale (`search.tsx`).
- **Tâches et transmissions** (`task/*`, `handovers.tsx`) : priorité, échéance, responsable, pièces jointes, statuts, confirmations de lecture.
- **Opérations** (`ops/*`) : températures, check-lists HACCP, DLC, planning, calendrier (lien ICS).
- **Stock** (`stock/*`) : produits, quantités, à recommander, seuils, entrées/sorties/pertes, inventaire, liste de commande, bons de commande, fournisseurs, export CSV.
- **RH** (`rh/*`) : pointage, congés et absences, **heures sup** (saisie, vue par employé et par mois, validation, export).
- **Notifications** (`notifications.tsx`) : liste et navigation vers la bonne page.
- **Administration** (`admin/*`) : entreprise (nom, photo, métiers), membres et rôles, invitations (créer, révoquer), autorisations, écran abonnement (informatif, **aucun paiement simulé**).
- **Pages légales** : `privacy.tsx`, `support.tsx` ; **OAuth Claude** : `oauth/consent.tsx`, qui marche déjà sur le web, ne pas le casser.

## 3. Composants natifs à remplacer ou adapter sur le web

Recherche-les toi-même (`grep`) ; état actuel connu :

| Natif (iPhone) | Où | Équivalent web à faire |
|---|---|---|
| `ActionSheetIOS` | channel/[id], ops/temperatures, ops/dlc, stock/orders, stock/suppliers, stock/order, (tabs)/library | helper commun `src/lib/actionSheet.ts` : ActionSheetIOS sur iOS, petit menu/modal maison sur le web |
| `@react-native-community/datetimepicker` | 5 fichiers (congés, heures sup, DLC, planning…) | composant `src/components/DateField.tsx` : DateTimePicker sur iOS, `<input type="date">` / `time` sur le web |
| `Alert.alert` avec boutons (≈30 fichiers) | partout | helper `src/lib/confirm.ts` : Alert sur iOS, modal de confirmation sur le web (`window.confirm` ne suffit pas pour 3 boutons) |
| Enregistrement vocal (expo-audio/expo-av) | channel/[id], _layout | `MediaRecorder` du navigateur (webm/opus) ; lecture OK pour les deux formats |
| expo-image-picker / document-picker | Attachments.tsx | input fichier + **glisser-déposer** sur ordinateur |
| expo-print / expo-sharing | PDF, exports | `window.print()` sur une page imprimable / téléchargement de fichier (déjà partiel dans `src/lib/share.ts`) |
| expo-notifications (push) | 1 fichier | sur le web : notifications en temps réel dans la page + badge ; Web Push optionnel, à signaler si clés VAPID nécessaires |
| expo-clipboard | 1 fichier | `navigator.clipboard` |
| Liens `tel:` / `maps://` | ItemView | sur le web : `tel:` OK, adresse → Google Maps |

## 4. Design ordinateur (le site doit faire « vrai logiciel », pas « appli étirée »)

- **Garder exactement l'identité** de l'app : encre / ivoire / or champagne, titres serif, logo (`src/theme.ts`, `src/components/ui.tsx`), modes clair et sombre.
- **Largeur ≥ 1024 px** : barre latérale gauche fixe (logo, entreprise, Accueil, Messages, Bibliothèque, Tâches, Stock, Opérations, RH, Profil, Admin) à la place de la barre d'onglets du bas. Contenu centré avec une largeur max lisible.
- **Messagerie sur ordinateur** : liste des canaux à gauche, conversation à droite (deux colonnes).
- **Bibliothèque** : liste + fiche côte à côte quand la place le permet.
- **Tablette / mobile web** : comportement identique à l'app (onglets en bas).
- Survol, curseur pointeur, focus clavier visible, raccourcis : Entrée pour envoyer, Maj+Entrée pour aller à la ligne, Échap pour fermer.
- Titre d'onglet du navigateur par page, favicon Relio, balises meta (description, Open Graph), page 404 propre.
- Accessibilité : contrastes, `accessibilityLabel` sur les boutons-icônes, navigation au clavier.

## 5. Mise en ligne automatique (c'est ce qui rend la synchronisation automatique)

Crée `.github/workflows/web-deploy.yml` :
- déclenché à chaque `push` sur `claude/intelligent-keller-w6pvrf` (et à la main, `workflow_dispatch`) ;
- étapes : `npm ci` → `npm run typecheck` → `npm test` → `npx expo export --platform web` → `npx eas-cli deploy --prod --non-interactive` ;
- variables `EXPO_PUBLIC_*` reprises de `eas.json` (profil production) ;
- secret `EXPO_TOKEN`.

**Identifiant externe nécessaire, à me demander clairement, sans jamais me demander de le coller dans la discussion.** Moi, je crée un jeton sur https://expo.dev/settings/access-tokens, puis je l'ajoute dans GitHub → dépôt `relio` → Settings → Secrets and variables → Actions → New repository secret, nom `EXPO_TOKEN`. Donne-moi ces étapes clic par clic.

Vérifie aussi dans Supabase (Auth → URL Configuration) que `https://relio.expo.app` et `https://relio.expo.app/**` sont autorisés comme URL de redirection.

## 6. Tests obligatoires

- `npm run typecheck && npm test && npm run test:db` à chaque fin de tâche.
- Export iOS toujours OK (règle d'or).
- **Tests Playwright du site** (dans `e2e/`, lancés avec `--trace off`), sur un export web servi en local, à 3 largeurs (390, 834, 1440 px) :
  - parcours entreprise : inscription → création entreprise → code d'invitation ;
  - parcours employé : rejoindre avec le code ;
  - **synchronisation** : deux navigateurs, deux comptes de la même entreprise ; un message ou une fiche créée par l'un apparaît chez l'autre sans recharger ;
  - **isolation** : un compte d'une autre entreprise ne voit rien ;
  - aucun écran ne doit planter (console sans erreur rouge).
  - Utilise des comptes de test dédiés, jamais mes vrais comptes. Supprime-les à la fin.
- Prends des captures d'écran ordinateur et mobile du résultat et envoie-les-moi.

## 7. Règles du projet (rappel, voir CLAUDE.md)

- Sécurité = RLS Supabase. Toute nouvelle table : `company_id` + RLS via `is_member()` / `has_perm()`. `src/lib/permissions.ts` reste le miroir de `default_perm()`.
- **Ne jamais simuler de paiement.** Colonnes d'abonnement modifiables uniquement par `service_role`.
- Paquet natif : `EXPO_OFFLINE=1 npx expo install <pkg>`.
- Pas de fonctionnalité non demandée ; signale clairement tout ce qui demande un identifiant externe.
- Commits clairs en français ; ne mets aucun nom de modèle dans les commits.

## 8. Synchronisation avec la discussion « app iPhone » (protocole à suivre à CHAQUE tâche)

Deux discussions Claude Code travaillent sur le **même dépôt et la même branche** :
- la discussion **App** ajoute des fonctionnalités ;
- toi, la discussion **Site**, tu assures que tout marche et est beau sur le web.

À chaque nouveau message de ma part, **avant de commencer** :
1. `git pull --no-rebase origin claude/intelligent-keller-w6pvrf`.
2. Lis la fin de `HANDOFF.md` et `git log --oneline -15` pour voir ce que la discussion App a ajouté depuis ta dernière tâche.
3. Pour chaque nouvel écran ou nouvelle fonctionnalité : vérifie-le sur le web et adapte-le si besoin (section 3 et 4). Ne réécris pas la logique métier faite par l'autre discussion : adapte seulement l'affichage et les composants natifs.

À la fin de chaque tâche :
4. Tests (section 6), puis mise à jour de `HANDOFF.md` dans la section **« Site web »** (crée-la si elle n'existe pas) : ce qui a été fait, ce qui reste, et les pièges web.
5. `git pull --no-rebase` encore, résous les conflits **sans perdre le travail de l'autre discussion**, puis `git push origin claude/intelligent-keller-w6pvrf`. La GitHub Action met le site en ligne toute seule.
6. Dis-moi en quelques lignes ce qui a changé et si quelque chose m'attend (identifiant, clic à faire).

Si `git push` est refusé parce que l'autre discussion a poussé entre-temps : `git pull --no-rebase`, retests, puis re-push. **Jamais de `--force`.**

## 9. Ordre de travail conseillé

1. Audit : export web, ouvre chaque route dans Playwright, liste ce qui plante ou est inutilisable. Envoie-moi la liste courte.
2. Helpers communs (actionSheet, confirm, DateField, enregistrement vocal web, fichiers).
3. Mise en page ordinateur (barre latérale, messagerie 2 colonnes).
4. Passe écran par écran (section 2) jusqu'à 100 %.
5. GitHub Action de déploiement + instructions EXPO_TOKEN pour moi.
6. Tests Playwright + captures.
7. HANDOFF.md, commit, push.

Commence maintenant par l'étape 0 puis l'audit.
