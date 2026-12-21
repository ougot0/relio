# Tests du site (Playwright)

1. Préparer les comptes de test : exécuter la partie 1 de `e2e/accounts.sql` (Supabase › SQL Editor).
2. `npm run test:e2e` : exporte le site dans `dist/`, le sert en local (http://localhost:8081) et lance :
   - `parcours` (ordinateur) : création d'entreprise + code, employé qui rejoint, synchro temps réel entre 2 navigateurs, isolation entre entreprises ;
   - `ecrans` à 390, 834 et 1440 px : chaque écran s'ouvre sans erreur rouge ; captures dans `e2e/screenshots/`.
3. Supprimer les comptes : partie 2 de `e2e/accounts.sql`.
