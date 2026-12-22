import { describe, expect, it } from '@jest/globals';
import { SUPPLIER_CATALOG, catalogUrl, logoUrl, safeWebsite, suppliersFor } from '../src/lib/supplierCatalog';

describe('annuaire fournisseurs', () => {
  it('clés uniques et adresses https valides', () => {
    expect(new Set(SUPPLIER_CATALOG.map((s) => s.key)).size).toBe(SUPPLIER_CATALOG.length);
    for (const s of SUPPLIER_CATALOG) expect(safeWebsite(catalogUrl(s))).toBe(catalogUrl(s));
  });
  it('propose d\'abord les fournisseurs du métier', () => {
    const l = suppliersFor(['patissier']);
    expect(l[0].for).toContain('patissier');
    expect(l.some((s) => s.key === 'metro')).toBe(true);
    expect(l.some((s) => s.key === 'cedeo')).toBe(false);
    expect(suppliersFor(['plombier']).map((s) => s.key)).toContain('cedeo');
  });
  it('refuse les adresses dangereuses', () => {
    expect(safeWebsite('javascript:alert(1)')).toBe('');
    expect(safeWebsite('www.metro.fr')).toBe('https://www.metro.fr');
    expect(safeWebsite('http://metro.fr/pro')).toBe('https://metro.fr/pro');
    expect(logoUrl('https://www.metro.fr/x')).toContain('domain=metro.fr');
  });
});
