import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { EMP_A, OWNER_A, OWNER_B, fillProfile, newUser, stateFile } from './helpers';

// Parcours réels sur la vraie base Supabase, avec des comptes de test dédiés.
// Prérequis : comptes créés et sans entreprise (e2e/accounts.sql, partie « préparer »).
test.describe.configure({ mode: 'serial' });

let code = '';
const RUN = Date.now().toString(36).slice(-4).toUpperCase();
const COMPANY_A = `E2E Pâtisserie ${RUN}`;

test.beforeAll(() => mkdirSync('e2e/.state', { recursive: true }));

test('entreprise : connexion, création de l\'entreprise, code d\'invitation', async ({ browser }) => {
  const { ctx, page, errors } = await newUser(browser, OWNER_A);
  await expect(page.getByText('Créer mon entreprise')).toBeVisible();
  await page.getByText('Créer mon entreprise').click();
  await fillProfile(page, 'Alice', 'Test');
  await page.getByLabel("Nom de l'entreprise").fill(COMPANY_A);
  await page.getByText('Pâtissier', { exact: true }).click();
  await page.getByText("Créer l'espace").click();
  await expect(page.getByText('Bonjour Alice')).toBeVisible();

  await page.goto('/admin/invitations');
  await page.getByText('Générer un code').click();
  const body = page.locator('body');
  await expect(body).toContainText(/[A-Z0-9]{5}-[A-Z0-9]{5}/);
  code = (await body.innerText()).match(/[A-Z0-9]{5}-[A-Z0-9]{5}/)![0];
  await ctx.storageState({ path: stateFile(OWNER_A) });
  expect(errors).toEqual([]);
  await ctx.close();
});

test('employé : rejoindre avec le code', async ({ browser }) => {
  const { ctx, page, errors } = await newUser(browser, EMP_A);
  await page.getByText('Rejoindre mon entreprise').click();
  await fillProfile(page, 'Bruno', 'Test');
  await page.getByPlaceholder('ABCDE-FGHJK').fill(code);
  await page.getByText("Rejoindre l'entreprise").click();
  await expect(page.getByText('Bonjour Bruno')).toBeVisible();
  await expect(page.getByText(COMPANY_A).first()).toBeVisible();
  await ctx.storageState({ path: stateFile(EMP_A) });
  expect(errors).toEqual([]);
  await ctx.close();
});

test('synchronisation : message et fiche visibles chez l\'autre sans recharger', async ({ browser }) => {
  const owner = await newUser(browser, OWNER_A);
  const emp = await newUser(browser, EMP_A);

  // Les deux ouvrent # Général
  for (const u of [owner, emp]) {
    await u.page.goto('/messages');
    await u.page.getByText('# Général').first().click();
    await expect(u.page.getByLabel('Message').last()).toBeVisible();
  }
  const msg = `Bonjour l'équipe ${RUN}`;
  const box = owner.page.getByLabel('Message').last();
  await box.fill(msg);
  await box.press('Enter'); // Entrée envoie sur ordinateur
  await expect(emp.page.getByText(msg).filter({ visible: true }).first()).toBeVisible();

  // Fiche créée par le dirigeant → apparaît dans la bibliothèque de l'employé
  await emp.page.goto('/library');
  await expect(emp.page.getByText('Recettes de pâtisserie')).toBeVisible();
  await owner.page.goto('/library');
  await owner.page.getByText('Recettes de pâtisserie').click();
  await owner.page.getByLabel('Nouvelle fiche').click();
  const title = `Tarte citron ${RUN}`;
  await owner.page.getByLabel('Titre').fill(title);
  await owner.page.getByText('Enregistrer', { exact: true }).click();
  await expect(owner.page.getByText(title).filter({ visible: true }).first()).toBeVisible();
  await emp.page.getByText('Recettes de pâtisserie').filter({ visible: true }).first().click();
  await expect(emp.page.getByText(title).filter({ visible: true }).first()).toBeVisible();

  expect([...owner.errors, ...emp.errors]).toEqual([]);
  await owner.ctx.close(); await emp.ctx.close();
});

test('isolation : un compte d\'une autre entreprise ne voit rien', async ({ browser }) => {
  const { ctx, page, errors } = await newUser(browser, OWNER_B);
  // Ce compte n'a pas d'entreprise : il ne voit que l'accueil d'inscription, aucune donnée de A.
  await expect(page.getByText('Créer mon entreprise')).toBeVisible();
  await page.getByText('Créer mon entreprise').click();
  await fillProfile(page, 'Chloé', 'Test');
  await page.getByLabel("Nom de l'entreprise").fill(`E2E Autre ${RUN}`);
  await page.getByText('Plombier', { exact: true }).click();
  await page.getByText("Créer l'espace").click();
  await expect(page.getByText('Bonjour Chloé')).toBeVisible();
  for (const path of ['/messages', '/library', '/admin/members', '/search']) {
    await page.goto(path);
    await page.waitForTimeout(1500);
    const text = await page.locator('body').innerText();
    expect(text).not.toContain(COMPANY_A);
    expect(text).not.toContain(RUN === '' ? '§' : `Tarte citron ${RUN}`);
    expect(text).not.toContain('Alice');
    expect(text).not.toContain('Bruno');
  }
  await page.goto('/search');
  await page.locator('input').first().fill('Tarte');
  await page.waitForTimeout(1500);
  expect(await page.locator('body').innerText()).not.toContain(`Tarte citron ${RUN}`);
  expect(errors).toEqual([]);
  await ctx.close();
});
