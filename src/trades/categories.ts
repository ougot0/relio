/**
 * Catégories de la bibliothèque. Une catégorie partagée par plusieurs métiers
 * (même clé) n'apparaît qu'une fois : c'est ce qui mutualise les contenus.
 */
export type Section = 'text' | 'fields' | 'ingredients' | 'steps' | 'checklist' | 'allergens' | 'photos' | 'attachments';

export interface Category {
  key: string;
  label: string;
  icon: string; // nom Ionicons
  sections: Section[];
  fields?: string[]; // champs d'information pré-remplis (ex. Client, Adresse)
}

const RECIPE: Section[] = ['text', 'ingredients', 'allergens', 'steps', 'photos', 'attachments'];
const SHEET: Section[] = ['text', 'fields', 'ingredients', 'allergens', 'steps', 'photos', 'attachments'];
const PROCEDURE: Section[] = ['text', 'steps', 'checklist', 'photos', 'attachments'];
const ITEM: Section[] = ['text', 'fields', 'photos', 'attachments'];

export const CATEGORIES: Record<string, Category> = {
  // Partagées
  fiches_techniques: { key: 'fiches_techniques', label: 'Fiches techniques', icon: 'document-text-outline', sections: SHEET, fields: ['Rendement', 'Coût de revient'] },
  materiel: { key: 'materiel', label: 'Matériel', icon: 'construct-outline', sections: ITEM, fields: ['Marque', 'Emplacement', 'Entretien'] },
  procedures: { key: 'procedures', label: 'Procédures internes', icon: 'list-outline', sections: PROCEDURE },
  cuissons: { key: 'cuissons', label: 'Cuissons', icon: 'flame-outline', sections: ['text', 'fields', 'steps', 'photos'], fields: ['Température', 'Durée', 'Four', 'Température à cœur', 'Repère'] },
  // Pâtissier
  recettes_patisserie: { key: 'recettes_patisserie', label: 'Recettes de pâtisserie', icon: 'ice-cream-outline', sections: RECIPE },
  procedes_fabrication: { key: 'procedes_fabrication', label: 'Procédés de fabrication', icon: 'flask-outline', sections: PROCEDURE },
  production: { key: 'production', label: 'Production', icon: 'layers-outline', sections: ['text', 'fields', 'ingredients', 'checklist', 'attachments'], fields: ['Date', 'Quantité'] },
  // Cuisinier
  recettes_cuisine: { key: 'recettes_cuisine', label: 'Recettes de cuisine', icon: 'restaurant-outline', sections: RECIPE },
  boissons: { key: 'boissons', label: 'Boissons & coffee shop', icon: 'cafe-outline', sections: RECIPE },
  mise_en_place: { key: 'mise_en_place', label: 'Mise en place', icon: 'checkbox-outline', sections: ['text', 'checklist', 'photos'] },
  menus: { key: 'menus', label: 'Menus', icon: 'book-outline', sections: ['text', 'fields', 'photos', 'attachments'], fields: ['Période', 'Prix'] },
  // Plombier
  fiches_intervention: { key: 'fiches_intervention', label: "Fiches d'intervention", icon: 'clipboard-outline', sections: ['text', 'fields', 'steps', 'checklist', 'photos', 'attachments'], fields: ['Client', 'Téléphone', 'Adresse', 'Date', 'Technicien'] },
  references_pieces: { key: 'references_pieces', label: 'Références de pièces', icon: 'barcode-outline', sections: ITEM, fields: ['Référence', 'Fournisseur', 'Prix'] },
  procedures_techniques: { key: 'procedures_techniques', label: 'Procédures techniques', icon: 'git-branch-outline', sections: PROCEDURE },
  entretien: { key: 'entretien', label: 'Entretien', icon: 'refresh-outline', sections: ['text', 'fields', 'checklist', 'attachments'], fields: ['Équipement', 'Fréquence'] },
  // ── Nouveaux métiers
  recettes_boulangerie: { key: 'recettes_boulangerie', label: 'Recettes de boulangerie', icon: 'nutrition-outline', sections: RECIPE },
  recettes_chocolaterie: { key: 'recettes_chocolaterie', label: 'Recettes de chocolaterie', icon: 'heart-outline', sections: RECIPE },
  temperage: { key: 'temperage', label: 'Tempérage & courbes', icon: 'thermometer-outline', sections: ['text', 'fields', 'steps'], fields: ['Chocolat', 'Fonte', 'Cristallisation', 'Travail'] },
  recettes_glaces: { key: 'recettes_glaces', label: 'Recettes de glaces & sorbets', icon: 'snow-outline', sections: RECIPE },
  evenements: { key: 'evenements', label: 'Événements & prestations', icon: 'calendar-outline', sections: ['text', 'fields', 'checklist', 'photos', 'attachments'], fields: ['Client', 'Date', 'Lieu', 'Nombre de personnes', 'Prix'] },
  cocktails: { key: 'cocktails', label: 'Cocktails', icon: 'wine-outline', sections: RECIPE },
  decoupes: { key: 'decoupes', label: 'Découpes & préparations', icon: 'cut-outline', sections: ['text', 'fields', 'steps', 'photos'], fields: ['Pièce', 'Poids', 'Rendement'] },
  recettes_charcuterie: { key: 'recettes_charcuterie', label: 'Recettes de charcuterie', icon: 'restaurant-outline', sections: RECIPE },
  tracabilite: { key: 'tracabilite', label: 'Origines & traçabilité', icon: 'qr-code-outline', sections: ['text', 'fields', 'attachments'], fields: ['Fournisseur', 'Origine', 'Lot', 'Date de réception'] },
  produits_mer: { key: 'produits_mer', label: 'Produits de la mer', icon: 'fish-outline', sections: ITEM, fields: ['Espèce', 'Origine', 'Saison', 'Prix au kg'] },
  fromages: { key: 'fromages', label: 'Fiches fromages', icon: 'pie-chart-outline', sections: ['text', 'fields', 'photos'], fields: ['Lait', 'Région', 'Affinage', 'Accords', 'Prix au kg'] },
  affinage: { key: 'affinage', label: 'Affinage & cave', icon: 'layers-outline', sections: PROCEDURE },
  pates_pizzas: { key: 'pates_pizzas', label: 'Pâtes & pizzas', icon: 'pizza-outline', sections: RECIPE },
  fiches_vins: { key: 'fiches_vins', label: 'Vins & spiritueux', icon: 'wine-outline', sections: ['text', 'fields', 'photos'], fields: ['Domaine', 'Appellation', 'Millésime', 'Cépages', 'Accords', 'Prix'] },
  references_produits: { key: 'references_produits', label: 'Références produits', icon: 'pricetags-outline', sections: ITEM, fields: ['Référence', 'Fournisseur', 'Prix'] },
  techniques_coiffure: { key: 'techniques_coiffure', label: 'Techniques & coupes', icon: 'cut-outline', sections: ['text', 'steps', 'photos', 'attachments'] },
  formules_couleur: { key: 'formules_couleur', label: 'Formules couleur', icon: 'color-palette-outline', sections: ['text', 'fields', 'photos'], fields: ['Client', 'Marque', 'Nuance', 'Oxydant', 'Temps de pose'] },
  fiches_clients: { key: 'fiches_clients', label: 'Fiches clients', icon: 'person-outline', sections: ['text', 'fields', 'photos'], fields: ['Client', 'Téléphone', 'Préférences', 'Dernière visite'] },
  produits_soins: { key: 'produits_soins', label: 'Produits & soins', icon: 'flask-outline', sections: ITEM, fields: ['Marque', 'Usage', 'Prix'] },
  protocoles_soins: { key: 'protocoles_soins', label: 'Protocoles de soins', icon: 'sparkles-outline', sections: ['text', 'fields', 'steps', 'checklist', 'photos'], fields: ['Durée', 'Prix', 'Produits'] },
  compositions: { key: 'compositions', label: 'Compositions florales', icon: 'flower-outline', sections: ['text', 'fields', 'ingredients', 'steps', 'photos'], fields: ['Occasion', 'Prix'] },
  fiches_vegetaux: { key: 'fiches_vegetaux', label: 'Fleurs & plantes', icon: 'leaf-outline', sections: ['text', 'fields', 'photos'], fields: ['Saison', 'Exposition', 'Arrosage', 'Entretien'] },
  modeles: { key: 'modeles', label: 'Modèles & réalisations', icon: 'images-outline', sections: ['text', 'fields', 'photos'], fields: ['Taille', 'Durée', 'Prix'] },
  protocoles_hygiene: { key: 'protocoles_hygiene', label: "Protocoles d'hygiène", icon: 'shield-checkmark-outline', sections: PROCEDURE },
  schemas: { key: 'schemas', label: 'Schémas & plans', icon: 'git-network-outline', sections: ['text', 'fields', 'photos', 'attachments'], fields: ['Client', 'Adresse', 'Date'] },
  normes_securite: { key: 'normes_securite', label: 'Normes & sécurité', icon: 'warning-outline', sections: PROCEDURE },
  chantiers: { key: 'chantiers', label: 'Chantiers', icon: 'business-outline', sections: ['text', 'fields', 'checklist', 'photos', 'attachments'], fields: ['Client', 'Adresse', 'Début', 'Fin', 'Statut'] },
  plans_fabrication: { key: 'plans_fabrication', label: 'Plans & fabrication', icon: 'resize-outline', sections: ['text', 'fields', 'steps', 'photos', 'attachments'], fields: ['Client', 'Dimensions', 'Essence', 'Finition'] },
  teintes: { key: 'teintes', label: 'Teintes & produits', icon: 'color-fill-outline', sections: ITEM, fields: ['Marque', 'Référence', 'Finition', 'Rendement'] },
  dosages: { key: 'dosages', label: 'Dosages & mélanges', icon: 'beaker-outline', sections: ['text', 'fields', 'ingredients', 'steps'], fields: ['Usage', 'Proportions', 'Temps de prise'] },
  fiches_vehicules: { key: 'fiches_vehicules', label: 'Fiches véhicules', icon: 'car-outline', sections: ['text', 'fields', 'checklist', 'photos', 'attachments'], fields: ['Client', 'Immatriculation', 'Modèle', 'Kilométrage'] },
  protocoles_nettoyage: { key: 'protocoles_nettoyage', label: 'Protocoles de nettoyage', icon: 'water-outline', sections: ['text', 'fields', 'steps', 'checklist', 'photos'], fields: ['Fréquence', 'Produits', 'Durée'] },
  sites_clients: { key: 'sites_clients', label: 'Sites clients', icon: 'location-outline', sections: ['text', 'fields', 'checklist', 'photos'], fields: ['Client', 'Adresse', 'Accès', 'Horaires'] },
  accueil: { key: 'accueil', label: 'Accueil & réception', icon: 'people-outline', sections: PROCEDURE },
  chambres: { key: 'chambres', label: 'Chambres & ménage', icon: 'bed-outline', sections: ['text', 'fields', 'checklist', 'photos'], fields: ['Chambre', 'Type', 'Équipements'] },
  merchandising: { key: 'merchandising', label: 'Vitrine & merchandising', icon: 'storefront-outline', sections: ['text', 'checklist', 'photos'] },
  argumentaires: { key: 'argumentaires', label: 'Argumentaires de vente', icon: 'chatbox-ellipses-outline', sections: ['text', 'fields', 'photos'], fields: ['Produit', 'Prix', 'Points forts'] },
  beneficiaires: { key: 'beneficiaires', label: 'Fiches bénéficiaires', icon: 'home-outline', sections: ['text', 'fields', 'checklist'], fields: ['Nom', 'Adresse', 'Accès', "Contact d'urgence", 'Consignes'] },
  gestes: { key: 'gestes', label: 'Gestes & bonnes pratiques', icon: 'hand-left-outline', sections: PROCEDURE },
  suivi_interventions: { key: 'suivi_interventions', label: 'Suivi des interventions', icon: 'time-outline', sections: ['text', 'fields', 'checklist', 'photos', 'attachments'], fields: ['Client', 'Statut', 'Prochaine visite'] },
};
