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
