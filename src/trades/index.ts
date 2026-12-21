import { CATEGORIES, type Category } from './categories';

/**
 * Registre des métiers. Pour ajouter un métier : ajouter une entrée ici
 * (et ses nouvelles catégories dans categories.ts). Aucune migration requise,
 * sauf le libellé du canal dans sync_trade_channels().
 */
export type TradeFamily = 'alimentation' | 'beaute' | 'batiment' | 'services';
export const FAMILY_LABELS: Record<TradeFamily, string> = {
  alimentation: 'Alimentation & restauration', beaute: 'Beauté & bien-être', batiment: 'Bâtiment & dépannage', services: 'Commerce & services',
};
/**
 * family : regroupement (choix du métier, emojis proposés en premier, modules alimentaires).
 * cuissons : jeux de cuissons courantes proposés dans l'onglet Cuissons.
 */
export interface Trade {
  key: string; label: string; icon: string; emoji: string; family: TradeFamily;
  categories: string[]; cuissons?: ('patisserie' | 'cuisine')[];
}

const BASE = ['materiel', 'procedures'];
export const TRADES: Trade[] = [
  // Alimentation & restauration
  { key: 'patissier', label: 'Pâtissier', icon: 'ice-cream-outline', emoji: '🍰', family: 'alimentation', cuissons: ['patisserie'],
    categories: ['recettes_patisserie', 'cuissons', 'fiches_techniques', 'procedes_fabrication', 'production', ...BASE] },
  { key: 'boulanger', label: 'Boulanger', icon: 'nutrition-outline', emoji: '🥖', family: 'alimentation', cuissons: ['patisserie'],
    categories: ['recettes_boulangerie', 'cuissons', 'fiches_techniques', 'procedes_fabrication', 'production', ...BASE] },
  { key: 'chocolatier', label: 'Chocolatier', icon: 'heart-outline', emoji: '🍫', family: 'alimentation', cuissons: ['patisserie'],
    categories: ['recettes_chocolaterie', 'temperage', 'fiches_techniques', 'production', ...BASE] },
  { key: 'glacier', label: 'Glacier', icon: 'snow-outline', emoji: '🍨', family: 'alimentation',
    categories: ['recettes_glaces', 'fiches_techniques', 'production', ...BASE] },
  { key: 'cuisinier', label: 'Cuisinier', icon: 'restaurant-outline', emoji: '🧑‍🍳', family: 'alimentation', cuissons: ['cuisine'],
    categories: ['recettes_cuisine', 'cuissons', 'boissons', 'fiches_techniques', 'mise_en_place', 'menus', ...BASE] },
  { key: 'traiteur', label: 'Traiteur', icon: 'fast-food-outline', emoji: '🥘', family: 'alimentation', cuissons: ['cuisine', 'patisserie'],
    categories: ['recettes_cuisine', 'cuissons', 'evenements', 'menus', 'fiches_techniques', 'mise_en_place', ...BASE] },
  { key: 'pizzaiolo', label: 'Pizzaiolo', icon: 'pizza-outline', emoji: '🍕', family: 'alimentation', cuissons: ['cuisine'],
    categories: ['pates_pizzas', 'cuissons', 'fiches_techniques', 'mise_en_place', 'menus', ...BASE] },
  { key: 'barman', label: 'Barman / Bar', icon: 'beer-outline', emoji: '🍸', family: 'alimentation',
    categories: ['cocktails', 'boissons', 'fiches_techniques', 'mise_en_place', 'menus', ...BASE] },
  { key: 'boucher', label: 'Boucher-charcutier', icon: 'flame-outline', emoji: '🥩', family: 'alimentation', cuissons: ['cuisine'],
    categories: ['decoupes', 'recettes_charcuterie', 'tracabilite', 'cuissons', 'fiches_techniques', ...BASE] },
  { key: 'poissonnier', label: 'Poissonnier', icon: 'fish-outline', emoji: '🐟', family: 'alimentation',
    categories: ['produits_mer', 'decoupes', 'tracabilite', ...BASE] },
  { key: 'fromager', label: 'Fromager', icon: 'pie-chart-outline', emoji: '🧀', family: 'alimentation',
    categories: ['fromages', 'affinage', 'tracabilite', ...BASE] },
  { key: 'caviste', label: 'Caviste', icon: 'wine-outline', emoji: '🍷', family: 'alimentation',
    categories: ['fiches_vins', 'references_produits', 'evenements', ...BASE] },
  { key: 'epicier', label: 'Épicier / Primeur', icon: 'basket-outline', emoji: '🧺', family: 'alimentation',
    categories: ['references_produits', 'tracabilite', 'merchandising', ...BASE] },
  // Beauté & bien-être
  { key: 'coiffeur', label: 'Coiffeur', icon: 'cut-outline', emoji: '💇', family: 'beaute',
    categories: ['techniques_coiffure', 'formules_couleur', 'fiches_clients', 'produits_soins', ...BASE] },
  { key: 'barbier', label: 'Barbier', icon: 'man-outline', emoji: '💈', family: 'beaute',
    categories: ['techniques_coiffure', 'fiches_clients', 'produits_soins', ...BASE] },
  { key: 'estheticien', label: 'Esthéticien(ne)', icon: 'sparkles-outline', emoji: '💅', family: 'beaute',
    categories: ['protocoles_soins', 'fiches_clients', 'produits_soins', 'protocoles_hygiene', ...BASE] },
  { key: 'tatoueur', label: 'Tatoueur', icon: 'brush-outline', emoji: '🖋️', family: 'beaute',
    categories: ['modeles', 'fiches_clients', 'protocoles_hygiene', ...BASE] },
  { key: 'fleuriste', label: 'Fleuriste', icon: 'flower-outline', emoji: '💐', family: 'beaute',
    categories: ['compositions', 'fiches_vegetaux', 'evenements', ...BASE] },
  // Bâtiment & dépannage
  { key: 'plombier', label: 'Plombier', icon: 'water-outline', emoji: '🚰', family: 'batiment',
    categories: ['fiches_intervention', 'references_pieces', 'procedures_techniques', 'entretien', 'suivi_interventions', ...BASE] },
  { key: 'electricien', label: 'Électricien', icon: 'flash-outline', emoji: '⚡', family: 'batiment',
    categories: ['fiches_intervention', 'schemas', 'references_pieces', 'procedures_techniques', 'normes_securite', 'suivi_interventions', ...BASE] },
  { key: 'chauffagiste', label: 'Chauffagiste / Clim', icon: 'thermometer-outline', emoji: '🔥', family: 'batiment',
    categories: ['fiches_intervention', 'entretien', 'references_pieces', 'procedures_techniques', 'normes_securite', 'suivi_interventions', ...BASE] },
  { key: 'serrurier', label: 'Serrurier', icon: 'key-outline', emoji: '🔑', family: 'batiment',
    categories: ['fiches_intervention', 'references_pieces', 'procedures_techniques', 'suivi_interventions', ...BASE] },
  { key: 'menuisier', label: 'Menuisier', icon: 'hammer-outline', emoji: '🪚', family: 'batiment',
    categories: ['plans_fabrication', 'chantiers', 'references_pieces', 'procedures_techniques', ...BASE] },
  { key: 'peintre', label: 'Peintre en bâtiment', icon: 'color-fill-outline', emoji: '🎨', family: 'batiment',
    categories: ['chantiers', 'teintes', 'procedures_techniques', ...BASE] },
  { key: 'macon', label: 'Maçon', icon: 'cube-outline', emoji: '🧱', family: 'batiment',
    categories: ['chantiers', 'dosages', 'procedures_techniques', 'normes_securite', ...BASE] },
  { key: 'carreleur', label: 'Carreleur', icon: 'grid-outline', emoji: '🔲', family: 'batiment',
    categories: ['chantiers', 'references_produits', 'dosages', 'procedures_techniques', ...BASE] },
  { key: 'couvreur', label: 'Couvreur', icon: 'home-outline', emoji: '🏠', family: 'batiment',
    categories: ['chantiers', 'references_produits', 'procedures_techniques', 'normes_securite', ...BASE] },
  { key: 'paysagiste', label: 'Paysagiste', icon: 'leaf-outline', emoji: '🌳', family: 'batiment',
    categories: ['chantiers', 'fiches_vegetaux', 'entretien', ...BASE] },
  { key: 'garagiste', label: 'Garagiste / Mécanicien', icon: 'car-outline', emoji: '🚗', family: 'batiment',
    categories: ['fiches_vehicules', 'references_pieces', 'procedures_techniques', 'entretien', 'suivi_interventions', ...BASE] },
  // Commerce & services
  { key: 'nettoyage', label: 'Nettoyage / Propreté', icon: 'water-outline', emoji: '🧹', family: 'services',
    categories: ['protocoles_nettoyage', 'sites_clients', 'references_produits', 'normes_securite', ...BASE] },
  { key: 'hotellerie', label: 'Hôtellerie', icon: 'bed-outline', emoji: '🛎️', family: 'services',
    categories: ['accueil', 'chambres', 'entretien', 'menus', ...BASE] },
  { key: 'commerce', label: 'Commerce / Boutique', icon: 'storefront-outline', emoji: '🛍️', family: 'services',
    categories: ['references_produits', 'merchandising', 'argumentaires', 'fiches_clients', ...BASE] },
  { key: 'aide_domicile', label: 'Aide à domicile', icon: 'heart-circle-outline', emoji: '🏡', family: 'services',
    categories: ['beneficiaires', 'gestes', 'protocoles_hygiene', ...BASE] },
];

export const tradesOf = (keys: string[]) => TRADES.filter((t) => keys.includes(t.key));
/** L'entreprise a-t-elle un métier de bouche (températures, DLC, allergènes) ? */
export const hasFood = (keys: string[]) => tradesOf(keys).some((t) => t.family === 'alimentation');
/** Familles des métiers choisis (pour proposer les bons emojis en premier). */
export const familiesOf = (keys: string[]) => [...new Set(tradesOf(keys).map((t) => t.family))];

export function tradeLabel(key: string) {
  return TRADES.find((t) => t.key === key)?.label ?? key;
}

/** Union ordonnée et sans doublon des catégories des métiers sélectionnés. */
export function categoriesFor(tradeKeys: string[]): Category[] {
  const seen = new Set<string>();
  const out: Category[] = [];
  for (const t of tradesOf(tradeKeys)) {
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
