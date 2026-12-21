import { expect, test } from '@playwright/test';
import { OWNER_A, stateFile, watchErrors } from './helpers';

// Chaque écran de l'app s'ouvre sans erreur rouge, à la largeur du projet (390, 834, 1440).
const PUBLIC = ['/welcome', '/auth', '/privacy', '/support', '/confirmed', '/oauth/consent', '/reset-password', '/page-qui-nexiste-pas'];
const PRIVATE = [
  '/', '/messages', '/library', '/tasks', '/profile', '/search', '/notifications', '/handovers', '/task/new',
  '/ops', '/ops/temperatures', '/ops/checklists', '/ops/dlc', '/ops/planning',
  '/stock', '/stock/item', '/stock/inventory', '/stock/order', '/stock/orders', '/stock/suppliers',
  '/rh/pointage', '/rh/conges', '/rh/heures-sup',
  '/admin/company', '/admin/members', '/admin/invitations', '/admin/subscription', '/item/edit', '/orders', '/orders/edit', '/program',
];

test('pages publiques', async ({ page }, info) => {
  const errors = watchErrors(page);
  for (const path of PUBLIC) {
    await page.goto(path);
    await page.waitForTimeout(700);
    await expect(page).toHaveTitle(/· Relio$/);
  }
  await page.goto('/welcome');
  await page.screenshot({ path: `e2e/screenshots/${info.project.name}-bienvenue.png` });
  expect(errors).toEqual([]);
});

test.describe('pages connectées', () => {
  test.use({ storageState: stateFile(OWNER_A) });
  test('tous les écrans', async ({ page }, info) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    for (const path of PRIVATE) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(700);
      expect(page.url(), path).not.toContain('/welcome');
      if (['/', '/messages', '/library', '/stock'].includes(path)) {
        await page.screenshot({ path: `e2e/screenshots/${info.project.name}${path === '/' ? '-accueil' : path.replace(/\//g, '-')}.png` });
      }
    }
    // Une conversation (deux colonnes sur ordinateur)
    await page.goto('/messages');
    await page.getByText('# Général').first().click();
    await expect(page.getByLabel('Message').last()).toBeVisible();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `e2e/screenshots/${info.project.name}-conversation.png` });
    expect(errors).toEqual([]);
  });
});
