# Relio — notes pour Claude

- App iOS (FR) : Expo SDK 58 + expo-router (`src/app/`), TypeScript, Supabase. Code non-route hors de `src/app/`.
- Ajouter un paquet natif : `EXPO_OFFLINE=1 npx expo install <pkg>` (api.expo.dev peut être bloqué).
- Sécurité = RLS dans `supabase/migrations/`. Toute nouvelle table : `company_id` + RLS via `is_member()` / `has_perm()`.
- Permissions : `src/lib/permissions.ts` doit rester le miroir de `default_perm()` SQL.
- Nouveau métier : `src/trades/index.ts` (+ catégories dans `categories.ts`, libellé canal dans `sync_trade_channels()`).
- Fin de chaque tâche : mettre à jour HANDOFF.md (passation complète). Avant de terminer : `npm run typecheck && npm test && npm run test:db`.
- Ne jamais simuler de paiement : colonnes d'abonnement modifiables uniquement par `service_role`.
- Deux discussions partagent la branche `claude/intelligent-keller-w6pvrf` (App iPhone + Site web, même code Expo) : `git pull --no-rebase` avant chaque tâche et avant push, jamais `--force`. Toute fonctionnalité doit aussi marcher sur le web (voir `docs/PROMPT_SITE_WEB.md`).
- Web (react-native-web) : jamais `ActionSheetIOS` ni datetimepicker directement → `showActionSheet` (`src/lib/dialog.ts`), `DateField` ; `Alert.alert/prompt` marchent (remplacés sur le web). Fichiers : `uploadFile`, `shareMessage`/`shareText`. Nouvel écran → titre dans `src/lib/webTitle.ts`. Ordinateur : `useDesktop()` (barre latérale `WebShell`). Tests du site : `npm run test:e2e` (voir `e2e/README.md`).
