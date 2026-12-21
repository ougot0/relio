# Relio — notes pour Claude

- App iOS (FR) : Expo SDK 58 + expo-router (`src/app/`), TypeScript, Supabase. Code non-route hors de `src/app/`.
- Ajouter un paquet natif : `EXPO_OFFLINE=1 npx expo install <pkg>` (api.expo.dev peut être bloqué).
- Sécurité = RLS dans `supabase/migrations/`. Toute nouvelle table : `company_id` + RLS via `is_member()` / `has_perm()`.
- Permissions : `src/lib/permissions.ts` doit rester le miroir de `default_perm()` SQL.
- Nouveau métier : `src/trades/index.ts` (+ catégories dans `categories.ts`, libellé canal dans `sync_trade_channels()`).
- Fin de chaque tâche : mettre à jour HANDOFF.md (passation complète). Avant de terminer : `npm run typecheck && npm test && npm run test:db`.
- Ne jamais simuler de paiement : colonnes d'abonnement modifiables uniquement par `service_role`.
