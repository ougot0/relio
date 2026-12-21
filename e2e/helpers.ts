import { expect, type Browser, type Page } from '@playwright/test';

// Comptes de test dédiés (jamais de vrais comptes). Créés et supprimés par e2e/accounts.sql.
export const PASSWORD = process.env.E2E_PASSWORD ?? 'E2e-Relio-2026!';
export const OWNER_A = process.env.E2E_OWNER_A ?? 'e2e-owner-a@relio.test';
export const EMP_A = process.env.E2E_EMP_A ?? 'e2e-emp-a@relio.test';
export const OWNER_B = process.env.E2E_OWNER_B ?? 'e2e-owner-b@relio.test';
export const stateFile = (email: string) => `e2e/.state/${email.split('@')[0]}.json`;

/** Relève les erreurs rouges de la console et les plantages de page. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`plantage : ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource|favicon|net::ERR_ABORTED/i.test(t)) return; // ressources annulées par la navigation
    errors.push(t);
  });
  return errors;
}

export async function login(page: Page, email: string) {
  await page.goto('/auth');
  await page.getByText("J'ai déjà un compte").click();
  const inputs = page.locator('input');
  await inputs.nth(0).fill(email);
  await inputs.nth(1).fill(PASSWORD);
  await page.getByText('Se connecter', { exact: true }).last().click();
  await expect(page).not.toHaveURL(/\/auth/);
}

export async function newUser(browser: Browser, email: string, viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await login(page, email);
  return { ctx, page, errors };
}

/** Remplit les champs Prénom / Nom (formulaire de profil). */
export async function fillProfile(page: Page, first: string, last: string) {
  await page.getByLabel('Prénom').fill(first);
  await page.getByLabel('Nom', { exact: true }).fill(last);
}
