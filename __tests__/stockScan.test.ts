import { describe, expect, it } from '@jest/globals';
import { matchItem, toScanLines } from '../src/lib/stockScan';

const items: { id: string; name: string; unit: 'kg' | 'bouteille' }[] = [
  { id: 'a', name: 'Beurre doux', unit: 'kg' },
  { id: 'b', name: 'Lait entier', unit: 'bouteille' },
  { id: 'c', name: 'Farine T55', unit: 'kg' },
];

describe('scan photo du stock', () => {
  it('rapproche les noms proches', () => {
    expect(matchItem('BEURRE DOUX', items)).toBe('a');
    expect(matchItem('Farine de blé T55', items)).toBe('c');
    expect(matchItem('Chocolat noir', items)).toBeNull();
  });
  it('valide la réponse et garde l\'unité de l\'article existant', () => {
    const lines = toScanLines({ items: [
      { name: 'Lait entier 1L', quantity: 6, unit: 'L', price: 1.234, match: 'b' },
      { name: 'Œufs', quantity: 30, unit: 'pcs', price: null, match: 'inconnu' },
      { name: '', quantity: 3, unit: 'kg', price: null, match: null },
      { name: 'Sucre', quantity: -2, unit: 'kg', price: null, match: null },
    ] }, items);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ itemId: 'b', unit: 'bouteille', quantity: 6, price: 1.23, include: true });
    expect(lines[1]).toMatchObject({ itemId: null, unit: 'pièce', quantity: 30 });
  });
  it('ignore une réponse invalide', () => {
    expect(toScanLines(null, items)).toEqual([]);
    expect(toScanLines({ items: 'x' }, items)).toEqual([]);
  });
});
