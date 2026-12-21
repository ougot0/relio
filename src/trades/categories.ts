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
  suivi_interventions: { key: 'suivi_interventions', label: 'Suivi des interventions', icon: 'time-outline', sections: ['text', 'fields', 'checklist', 'photos', 'attachments'], fields: ['Client', 'Statut', 'Prochaine visite'] },
};
