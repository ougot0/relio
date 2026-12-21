import { defineConfig } from '@playwright/test';

// Tests du site (export web servi en local). Voir e2e/README.md.
// Lancer : npm run test:e2e   (exporte le site puis lance les tests, --trace off)
export default defineConfig({
  testDir: 'e2e',
  testMatch: /.*\.e2e\.ts/,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:8081', trace: 'off', screenshot: 'off', locale: 'fr-FR', timezoneId: 'Europe/Paris' },
  webServer: { command: 'node e2e/serve.js dist 8081', url: 'http://localhost:8081', reuseExistingServer: true },
  projects: [
    // Parcours avec données (création d'entreprise, synchro, isolation) : une seule fois, sur ordinateur.
    { name: 'parcours', testMatch: /parcours\.e2e\.ts/, use: { viewport: { width: 1440, height: 900 } } },
    // Chaque écran, sans erreur, aux 3 largeurs.
    { name: 'mobile-390', testMatch: /ecrans\.e2e\.ts/, dependencies: ['parcours'], use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'tablette-834', testMatch: /ecrans\.e2e\.ts/, dependencies: ['parcours'], use: { viewport: { width: 834, height: 1112 }, hasTouch: true } },
    { name: 'ordinateur-1440', testMatch: /ecrans\.e2e\.ts/, dependencies: ['parcours'], use: { viewport: { width: 1440, height: 900 } } },
  ],
});
