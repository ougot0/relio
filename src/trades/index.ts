import { CATEGORIES, type Category } from './categories';

/**
 * Registre des métiers. Pour ajouter un métier : ajouter une entrée ici
 * (et ses nouvelles catégories dans categories.ts). Aucune migration requise,
 * sauf le libellé du canal dans sync_trade_channels().
 */
export interface Trade { key: string; label: string; icon: string; categories: string[] }

export const TRADES: Trade[] = [
  { key: 'patissier', label: 'Pâtissier', icon: 'ice-cream-outline',
    categories: ['recettes_patisserie', 'cuissons', 'fiches_techniques', 'procedes_fabrication', 'materiel', 'production', 'procedures'] },
  { key: 'cuisinier', label: 'Cuisinier', icon: 'restaurant-outline',
    categories: ['recettes_cuisine', 'cuissons', 'boissons', 'fiches_techniques', 'mise_en_place', 'menus', 'materiel', 'procedures'] },
  { key: 'plombier', label: 'Plombier', icon: 'water-outline',
    categories: ['fiches_intervention', 'materiel', 'references_pieces', 'procedures_techniques', 'entretien', 'suivi_interventions', 'procedures'] },
];

export function tradeLabel(key: string) {
  return TRADES.find((t) => t.key === key)?.label ?? key;
}

/** Union ordonnée et sans doublon des catégories des métiers sélectionnés. */
export function categoriesFor(tradeKeys: string[]): Category[] {
  const seen = new Set<string>();
  const out: Category[] = [];
  for (const t of TRADES.filter((x) => tradeKeys.includes(x.key))) {
    for (const c of t.categories) {
      if (!seen.has(c) && CATEGORIES[c]) { seen.add(c); out.push(CATEGORIES[c]); }
    }
  }
  return out;
}

export function categoryLabel(key: string) {
  return CATEGORIES[key]?.label ?? key;
}

export { CATEGORIES };
export type { Category };
