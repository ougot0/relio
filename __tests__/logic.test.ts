import { describe, expect, it } from "@jest/globals";
import { categoriesFor } from '../src/trades';
import { can, defaultPerm } from '../src/lib/permissions';
import { diffVersions } from '../src/lib/diff';
import { trialDaysLeft } from '../src/lib/plans';

describe('métiers', () => {
  it('mutualise les catégories communes sans doublon', () => {
    const keys = categoriesFor(['patissier', 'cuisinier']).map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(expect.arrayContaining(['recettes_patisserie', 'recettes_cuisine', 'boissons', 'fiches_techniques']));
    expect(keys.filter((k) => k === 'materiel')).toHaveLength(1);
  });
  it('ignore un métier inconnu', () => {
    expect(categoriesFor(['inconnu'])).toEqual([]);
  });
});

describe('permissions', () => {
  it('dirigeant a tout, même si désactivé', () => {
    expect(can({ role: 'dirigeant', permissions: { library_edit: false } }, 'library_edit')).toBe(true);
  });
  it('surcharges par membre', () => {
    expect(can({ role: 'employe', permissions: {} }, 'library_edit')).toBe(true);
    expect(can({ role: 'employe', permissions: { library_edit: false } }, 'library_edit')).toBe(false);
    expect(can({ role: 'employe', permissions: { tasks_manage: true } }, 'tasks_manage')).toBe(true);
    expect(defaultPerm('responsable', 'messages_pin')).toBe(true);
    expect(can(null, 'library_edit')).toBe(false);
  });
});

describe('versions', () => {
  it('liste les champs modifiés', () => {
    const d = diffVersions(
      { title: 'Tarte', content: { text: 'a', steps: ['x'] } },
      { title: 'Tarte', content: { text: 'b', steps: ['x'] } },
    );
    expect(d).toEqual([{ field: 'Description', before: 'a', after: 'b' }]);
  });
});

it("jours d'essai restants", () => {
  expect(trialDaysLeft('2026-01-15T00:00:00Z', new Date('2026-01-01T00:00:00Z'))).toBe(14);
  expect(trialDaysLeft('2025-01-01T00:00:00Z')).toBe(0);
});

import { dlcState, periodStart, scaleQuantity, toCsv } from '../src/lib/ops';

describe('opérations', () => {
  const mer = new Date(2026, 11, 23, 15); // mercredi 23/12/2026
  it('calcule la période des check-lists', () => {
    expect(periodStart('quotidienne', mer)).toBe('2026-12-23');
    expect(periodStart('hebdomadaire', mer)).toBe('2026-12-21');
    expect(periodStart('mensuelle', mer)).toBe('2026-12-01');
    expect(periodStart('hebdomadaire', new Date(2026, 11, 27))).toBe('2026-12-21'); // dimanche
  });
  it('signale les DLC', () => {
    expect(dlcState('2026-12-22', mer)).toBe('depassee');
    expect(dlcState('2026-12-24', mer)).toBe('bientot');
    expect(dlcState('2026-12-30', mer)).toBe('ok');
  });
  it('multiplie les quantités', () => {
    expect(scaleQuantity('250 g', 2)).toBe('500 g');
    expect(scaleQuantity('1,5 L', 2)).toBe('3 L');
    expect(scaleQuantity('3 œufs', 0.5)).toBe('1,5 œufs');
    expect(scaleQuantity('une pincée', 3)).toBe('une pincée');
  });
  it('exporte en CSV', () => {
    expect(toCsv([['a', 'b;c'], [1, 'x"y']])).toBe('\ufeffa;"b;c"\n1;"x""y"');
  });
});

import { convert, fmtHours, ingredientCost, isLow, orderText, parseNum, stockValue, toOrder } from '../src/lib/stock';

describe('stock', () => {
  it('quantité à recommander', () => {
    expect(toOrder({ quantity: 4, min_quantity: 5, par_quantity: 25 })).toBe(21);
    expect(toOrder({ quantity: 30, min_quantity: 5, par_quantity: 25 })).toBe(0);
    expect(toOrder({ quantity: 3, min_quantity: 5, par_quantity: null })).toBe(7);
    expect(toOrder({ quantity: 8, min_quantity: 5, par_quantity: null })).toBe(0);
    expect(isLow({ quantity: 5, min_quantity: 5 })).toBe(true);
    expect(isLow({ quantity: 0, min_quantity: 0 })).toBe(false);
  });
  it('conversions et coût de revient', () => {
    expect(convert(250, 'g', 'kg')).toBe(0.25);
    expect(convert(50, 'cl', 'L')).toBe(0.5);
    expect(convert(1, 'kg', 'L')).toBeNull();
    expect(ingredientCost('250', 'g', { price: 2, unit: 'kg' })).toBe(0.5);
    expect(ingredientCost('3', '', { price: 0.3, unit: 'pièce' })).toBeCloseTo(0.9);
    expect(ingredientCost('3', 'g', { price: null, unit: 'kg' })).toBeNull();
    expect(parseNum('1,5')).toBe(1.5);
    expect(parseNum('')).toBeNull();
    expect(stockValue([{ quantity: 2, price: 1.5 }, { quantity: 3, price: null }])).toBe(3);
  });
  it('heures et bon de commande', () => {
    expect(fmtHours(7.5)).toBe('7 h 30');
    expect(orderText('Café', 'Metro', [{ item_id: 'x', name: 'Farine', qty: 21, unit: 'kg', price: null }])).toContain('• Farine : 21 kg');
  });
});

import { ALL_EMOJIS, suggestEmoji } from '../src/lib/emoji';

it('emojis produits', () => {
  expect(ALL_EMOJIS.length).toBeGreaterThanOrEqual(150);
  expect(suggestEmoji('Croissant au beurre')).toBe('🥐');
  expect(suggestEmoji('Pain au chocolat')).toBe('🥐');
  expect(suggestEmoji('Tarte aux pommes')).toBe('🥧');
  expect(suggestEmoji('Fraises')).toBe('🍓');
  expect(suggestEmoji('Farine T55')).toBe('🌾');
  expect(suggestEmoji('Café latte')).toBe('☕');
  expect(suggestEmoji('Remplacement mitigeur')).toBe('🚰');
  expect(suggestEmoji('Procédure ouverture')).toBeNull();
});

import { PASTRY_ICONS, suggestPastry } from '../src/lib/pastryIcons';
import { suggestIcon } from '../src/lib/emoji';

describe('icônes pâtisserie', () => {
  it('catalogue et suggestions', () => {
    expect(PASTRY_ICONS.length).toBeGreaterThanOrEqual(90);
    expect(new Set(PASTRY_ICONS.map((i) => i.id)).size).toBe(PASTRY_ICONS.length);
    expect(suggestPastry('Crème noisette')).toBe('rl:creme-noisette');
    expect(suggestPastry('Crème vanille bourbon')).toBe('rl:creme-vanille');
    expect(suggestPastry('Ganache montée chocolat blanc')).toBe('rl:ganache-blanc');
    expect(suggestPastry('Ganache')).toBe('rl:ganache');
    expect(suggestPastry('Éclairs au café')).toBe('rl:eclair-cafe');
    expect(suggestPastry('Macarons pistache')).toBe('rl:macaron-pistache');
    expect(suggestPastry('Tarte au citron meringuée')).toBe('rl:tarte-citron');
    expect(suggestPastry('Paris-Brest')).toBe('rl:paris-brest');
    expect(suggestIcon('Croissant')).toBe('🥐');
    for (const i of PASTRY_ICONS) expect(i.svg).toMatch(/^<svg[\s\S]*<\/svg>$/);
  });
});

import { monthStart, overtimeTotals } from '../src/lib/stock';
describe('heures sup', () => {
  it('calcule les bornes de mois', () => {
    expect(monthStart(new Date(2026, 0, 15))).toBe('2026-01-01');
    expect(monthStart(new Date(2026, 0, 15), -1)).toBe('2025-12-01');
    expect(monthStart(new Date(2026, 11, 31), 1)).toBe('2027-01-01');
  });
  it('totalise par employé sans les refusées', () => {
    const t = overtimeTotals([
      { user_id: 'a', hours: 1.5, status: 'a_valider' },
      { user_id: 'a', hours: 2, status: 'validee' },
      { user_id: 'b', hours: 5, status: 'refusee' },
      { user_id: 'b', hours: 1, status: 'validee' },
    ]);
    expect(t).toEqual([{ user_id: 'a', hours: 3.5, count: 2 }, { user_id: 'b', hours: 1, count: 1 }]);
  });
});

import { dayLabel, linesTotal, readySms, remaining } from '../src/lib/orders';
describe('commandes clients', () => {
  it('calcule total et reste à payer', () => {
    expect(linesTotal([{ label: 'Fraisier', qty: 2, price: 32.5 }, { label: 'Bougies', qty: 1, price: null }])).toBe(65);
    expect(linesTotal([{ label: 'Intervention', qty: 1, price: null }])).toBeNull();
    expect(remaining(65, 20)).toBe(45);
    expect(remaining(10, 20)).toBe(0);
    expect(remaining(null, 5)).toBeNull();
  });
  it('libelle les jours', () => {
    const now = new Date(2026, 11, 21, 9);
    expect(dayLabel(new Date(2026, 11, 21, 18).toISOString(), now)).toBe("Aujourd'hui");
    expect(dayLabel(new Date(2026, 11, 22, 8).toISOString(), now)).toBe('Demain');
    expect(dayLabel(new Date(2026, 11, 20, 8).toISOString(), now)).toBe('En retard');
  });
  it('rédige le SMS « prête »', () => {
    expect(readySms('Café Lumière', { client_name: 'Mme Martin', total: 32, deposit: 10 })).toContain('22,00 €');
    expect(readySms('Café Lumière', { client_name: 'Mme Martin', total: null, deposit: null })).not.toContain('€');
  });
});

import { orderSummary, orderTitle } from '../src/lib/orders';
describe('commandes simplifiées', () => {
  it('titre et résumé sans client', () => {
    expect(orderTitle({ client_name: '', description: 'Gâteau mangue passion' })).toBe('Gâteau mangue passion');
    expect(orderTitle({ client_name: 'Léa', description: 'Fraisier' })).toBe('Léa');
    expect(orderTitle({ client_name: '', description: '' })).toBe('Commande');
    expect(orderSummary({ client_name: 'Léa', description: 'Fraisier', servings: '8-10 pers.', lines: [] })).toBe('Fraisier · 8-10 pers.');
    expect(readySms('Café', { client_name: '', total: null, deposit: null })).toMatch(/^Bonjour, /);
  });
});

import { applyPerson, currentWord, detectPeople, suggestPeople } from '../src/lib/mentions';
describe('mentions sans @', () => {
  const team = [{ id: '1', first: 'Yotam', last: 'Marec' }, { id: '2', first: 'Léa', last: 'Durand' }, { id: '3', first: 'Yanis', last: 'B' }];
  it('propose dès la première lettre', () => {
    expect(currentWord('Crémeux passion Y')).toBe('Y');
    expect(suggestPeople('Crémeux passion Y', team).map((p) => p.id)).toEqual(['1', '3']);
    expect(suggestPeople('Crémeux passion Yo', team).map((p) => p.id)).toEqual(['1']);
    expect(suggestPeople('Ganache lea', team).map((p) => p.id)).toEqual([]);
    expect(suggestPeople('Ganache le', team).map((p) => p.id)).toEqual(['2']);
    expect(suggestPeople('Crémeux passion ', team)).toEqual([]);
  });
  it('complète et détecte les membres cités', () => {
    expect(applyPerson('Crémeux passion Yo', team[0])).toBe('Crémeux passion Yotam ');
    expect(detectPeople('Crémeux passion Yotam et Léa', team)).toEqual(['1', '2']);
    expect(detectPeople('Crème yotamique', team)).toEqual([]);
  });
});

import { addDays as plusDays, isoDate as iso, monday } from '../src/lib/ops';
describe('semaine du programme', () => {
  it('trouve le lundi', () => {
    expect(iso(monday(new Date(2026, 11, 21)))).toBe('2026-12-21'); // lundi
    expect(iso(monday(new Date(2026, 11, 27)))).toBe('2026-12-21'); // dimanche
    expect(iso(monday(new Date(2026, 11, 27), 1))).toBe('2026-12-28');
    expect(iso(plusDays(new Date(2026, 11, 31), 1))).toBe('2027-01-01');
  });
});

import { CUISSONS_CUISINE, CUISSONS_PATISSERIE, cuissonContent } from '../src/lib/cuissons';
describe('cuissons', () => {
  it('catégorie partagée pâtissier + cuisinier, absente chez le plombier', () => {
    expect(categoriesFor(['patissier', 'cuisinier']).filter((c) => c.key === 'cuissons')).toHaveLength(1);
    expect(categoriesFor(['plombier']).some((c) => c.key === 'cuissons')).toBe(false);
  });
  it('cuissons courantes uniques et complètes', () => {
    const all = [...CUISSONS_PATISSERIE, ...CUISSONS_CUISINE];
    expect(new Set(all.map((c) => c.title)).size).toBe(all.length);
    expect(cuissonContent(CUISSONS_PATISSERIE[0]).fields['Température']).toBe('170 °C');
  });
});

describe('métiers', () => {
  const { TRADES, categoriesFor, hasFood, familiesOf, tradesOf } = require('../src/trades');
  const { CATEGORIES } = require('../src/trades/categories');
  const { EMOJI_GROUPS, emojiGroupsFor, suggestEmoji } = require('../src/lib/emoji');
  it('une trentaine de métiers, clés uniques, catégories existantes', () => {
    expect(TRADES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(TRADES.map((t: any) => t.key)).size).toBe(TRADES.length);
    for (const t of TRADES) for (const k of t.categories) expect(CATEGORIES[k]).toBeDefined();
  });
  it('catégories mutualisées sans doublon', () => {
    const keys = categoriesFor(['patissier', 'boulanger', 'cuisinier']).map((c: any) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toContain('cuissons');
  });
  it('familles et alimentation', () => {
    expect(hasFood(['coiffeur'])).toBe(false);
    expect(hasFood(['coiffeur', 'boulanger'])).toBe(true);
    expect(familiesOf(['coiffeur', 'plombier'])).toEqual(expect.arrayContaining(['beaute', 'batiment']));
    expect(tradesOf(['inconnu'])).toEqual([]);
  });
  it('emojis : groupes du métier en premier', () => {
    expect(new Set(EMOJI_GROUPS.map((g: any) => g.label)).size).toBe(EMOJI_GROUPS.length);
    expect(emojiGroupsFor(['beaute'])[0].families).toContain('beaute');
    expect(suggestEmoji('Coupe homme')).toBe('💇');
    expect(suggestEmoji('Vidange moteur')).toBe('🛢️');
  });
});

describe('retour OAuth', () => {
  const { parseAuthUrl } = require('../src/lib/authUrl');
  it('lit les jetons du fragment et le code PKCE', () => {
    expect(parseAuthUrl('relio://auth-callback#access_token=a&refresh_token=r&token_type=bearer')).toMatchObject({ access_token: 'a', refresh_token: 'r' });
    expect(parseAuthUrl('https://relio.expo.app/auth-callback?code=xyz')).toMatchObject({ code: 'xyz' });
    expect(parseAuthUrl('https://relio.expo.app/auth-callback?error=access_denied&error_description=Refus')).toMatchObject({ error: 'Refus' });
  });
});
