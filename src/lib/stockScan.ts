import { UNITS, type StockItem, type Unit } from './stock';

/** Ligne proposée par le scan photo, modifiable avant l'ajout au stock. */
export interface ScanLine {
  key: string;
  name: string;
  quantity: number;
  unit: Unit;
  price: number | null;
  /** Article existant auquel ajouter la quantité, sinon null = nouveau produit. */
  itemId: string | null;
  include: boolean;
}

type Ref = Pick<StockItem, 'id' | 'name' | 'unit'>;

export const normName = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Trouve l'article existant le plus proche par le nom (égalité, inclusion, puis mots communs). */
export function matchItem(name: string, items: Ref[]): string | null {
  const n = normName(name);
  if (!n) return null;
  const exact = items.find((i) => normName(i.name) === n);
  if (exact) return exact.id;
  const words = n.split(' ').filter((w) => w.length > 2);
  let best: { id: string; score: number } | null = null;
  for (const i of items) {
    const m = normName(i.name);
    if (!m) continue;
    if (m.includes(n) || n.includes(m)) return i.id;
    const iw = m.split(' ').filter((w) => w.length > 2);
    const common = words.filter((w) => iw.includes(w)).length;
    const score = common / Math.max(words.length, iw.length, 1);
    if (common && score >= 0.5 && (!best || score > best.score)) best = { id: i.id, score };
  }
  return best?.id ?? null;
}

const asUnit = (u: unknown): Unit => {
  const s = String(u ?? '').trim();
  const found = UNITS.find((x) => x.toLowerCase() === s.toLowerCase());
  if (found) return found;
  if (/^(pcs?|pi[eè]ces?|unit[eé]s?|u)$/i.test(s)) return 'pièce';
  if (/^(l|litres?)$/i.test(s)) return 'L';
  if (/^(kilos?|kgs?)$/i.test(s)) return 'kg';
  return 'pièce';
};

/** Valide la réponse brute du serveur et la transforme en lignes éditables. */
export function toScanLines(raw: unknown, items: Ref[]): ScanLine[] {
  const list = (raw as { items?: unknown })?.items;
  if (!Array.isArray(list)) return [];
  const ids = new Set(items.map((i) => i.id));
  return list.flatMap((r, idx) => {
    const name = String((r as { name?: unknown })?.name ?? '').trim().slice(0, 80);
    const quantity = Number((r as { quantity?: unknown }).quantity);
    if (!name || !Number.isFinite(quantity) || quantity <= 0 || quantity >= 1e9) return [];
    const p = (r as { price?: unknown }).price;
    const price = p == null || !Number.isFinite(Number(p)) || Number(p) < 0 ? null : Math.round(Number(p) * 100) / 100;
    const m = (r as { match?: unknown }).match;
    const itemId = typeof m === 'string' && ids.has(m) ? m : matchItem(name, items);
    const unit = itemId ? asUnit(items.find((i) => i.id === itemId)?.unit) : asUnit((r as { unit?: unknown }).unit);
    return [{ key: `l${idx}`, name, quantity: Math.round(quantity * 1000) / 1000, unit, price, itemId, include: true }];
  });
}
