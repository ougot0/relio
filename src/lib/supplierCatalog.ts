import { TRADES, type TradeFamily } from '../trades';

/**
 * Annuaire de fournisseurs professionnels (France).
 * `for` : clés de métiers, familles ('alimentation'…) ou '*' pour tous.
 * Aucune intégration de panier : « Commander » copie la liste puis ouvre
 * l'adresse du fournisseur (l'app s'ouvre si elle est installée et gère ce lien).
 */
export type SupplierTag = 'casher' | 'halal' | 'bio' | 'italien' | 'asiatique' | 'emballage';
export const TAG_LABELS: Record<SupplierTag, string> = {
  casher: 'Casher', halal: 'Halal', bio: 'Bio', italien: 'Italien', asiatique: 'Asiatique', emballage: 'Emballages',
};
export interface CatalogSupplier { key: string; name: string; domain: string; about: string; for: string[]; tags?: SupplierTag[] }

const S = (key: string, name: string, domain: string, about: string, ...forWhom: string[]): CatalogSupplier =>
  ({ key, name, domain, about, for: forWhom });

const T = (s: CatalogSupplier, ...tags: SupplierTag[]): CatalogSupplier => ({ ...s, tags });

const FOOD = 'alimentation';
const PASTRY = ['patissier', 'boulanger', 'chocolatier', 'glacier', 'traiteur'];
const KITCHEN = ['cuisinier', 'traiteur', 'pizzaiolo', 'hotellerie'];
const DRINKS = ['barman', 'cuisinier', 'caviste', 'hotellerie', 'traiteur'];
const HAIR = ['coiffeur', 'barbier'];
const PLUMB = ['plombier', 'chauffagiste'];
const BUILD = ['macon', 'carreleur', 'couvreur', 'menuisier', 'peintre', 'plombier', 'electricien', 'chauffagiste', 'serrurier', 'paysagiste'];

export const SUPPLIER_CATALOG: CatalogSupplier[] = [
  // Alimentation & restauration : généralistes
  S('metro', 'Metro', 'metro.fr', 'Grossiste alimentaire et non alimentaire pour les pros', FOOD, 'hotellerie', 'commerce'),
  S('foodflow', 'FoodFlow', 'foodflow.com', 'Grossiste alimentaire avec app : commande avant minuit, livré le lendemain (IDF, Hauts-de-France, Lyon, Bruxelles)', FOOD, 'hotellerie'),
  S('foodomarket', 'Foodomarket', 'foodomarket.com', 'Plateforme de commande auprès de fournisseurs alimentaires', FOOD, 'hotellerie'),
  S('promocash', 'Promocash', 'promocash.com', 'Cash & carry pour la restauration et les commerces', FOOD, 'hotellerie', 'commerce'),
  S('transgourmet', 'Transgourmet', 'transgourmet.fr', 'Livraison alimentaire pour la restauration', FOOD, 'hotellerie'),
  S('sysco', 'Sysco France', 'sysco.fr', 'Produits frais, surgelés et épicerie livrés', FOOD, 'hotellerie'),
  S('pomona', 'Pomona', 'pomona.fr', 'Distribution alimentaire pour la restauration', FOOD, 'hotellerie'),
  S('episaveurs', 'EpiSaveurs', 'episaveurs.fr', 'Épicerie, crèmerie et produits d\'entretien (Pomona)', FOOD, 'hotellerie'),
  S('passionfroid', 'PassionFroid', 'passionfroid.fr', 'Produits frais et surgelés (Pomona)', FOOD, 'hotellerie'),
  S('terreazur', 'TerreAzur', 'terreazur.fr', 'Fruits, légumes et produits de la mer (Pomona)', FOOD, 'hotellerie'),
  S('davigel', 'Davigel', 'davigel.fr', 'Surgelés pour la restauration', ...KITCHEN, 'boulanger'),
  S('rungis', 'Rungis Marché International', 'rungisinternational.com', 'Grossistes en produits frais, fleurs et marée', FOOD, 'fleuriste'),
  // Pâtisserie, boulangerie, chocolat
  S('vf', 'Disgroup By\'VF', 'vf-distribution.fr', 'Matières premières et ustensiles de pâtisserie', ...PASTRY),
  S('valrhona', 'Valrhona', 'valrhona.com', 'Chocolats de couverture et pralinés', ...PASTRY, 'cuisinier'),
  S('cacaobarry', 'Cacao Barry', 'cacao-barry.com', 'Chocolats et décors pour la pâtisserie', ...PASTRY),
  S('callebaut', 'Callebaut', 'callebaut.com', 'Chocolat belge pour les professionnels', ...PASTRY),
  S('delifrance', 'Délifrance', 'delifrance.com', 'Viennoiseries, pains et pâtisseries surgelés', ...PASTRY, 'cuisinier', 'hotellerie'),
  S('mora', 'Mora', 'mora.fr', 'Ustensiles de pâtisserie et de cuisine', ...PASTRY, 'cuisinier'),
  S('patisdecor', 'Patisdécor', 'patisdecor.fr', 'Décors, moules et ingrédients de pâtisserie', ...PASTRY),
  S('cerfdellier', 'Cerf Dellier', 'cerfdellier.com', 'Matériel de pâtisserie et de cuisine', ...PASTRY, 'cuisinier'),
  S('meilleurduchef', 'Meilleur du Chef', 'meilleurduchef.com', 'Ustensiles, moules et ingrédients', ...PASTRY, 'cuisinier'),
  // Boissons
  S('franceboissons', 'France Boissons', 'france-boissons.fr', 'Bières, softs, vins et spiritueux pour les CHR', ...DRINKS),
  S('c10', 'C10', 'c10.fr', 'Distributeur de boissons pour les CHR', ...DRINKS),
  S('richard', 'Cafés Richard', 'cafes-richard.fr', 'Café, thé, vins et équipement de bar', ...DRINKS, 'patissier', 'boulanger'),
  // Matériel CHR, tenues, emballages
  S('chomette', 'Chomette', 'chomette.com', 'Art de la table et matériel de restauration', ...KITCHEN, 'barman', 'patissier'),
  S('nisbets', 'Nisbets', 'nisbets.fr', 'Matériel de cuisine professionnelle', ...KITCHEN, 'barman', ...PASTRY),
  S('bragard', 'Bragard', 'bragard.com', 'Tenues de cuisine et de service', ...KITCHEN, ...PASTRY, 'boucher', 'barman'),
  T(S('raja', 'Raja', 'raja.fr', 'Emballages et fournitures', '*'), 'emballage'),
  T(S('emballagefute', 'Emballage Futé', 'emballagefute.com', 'Boîtes à gâteaux, sacs et emballages de boulangerie', ...PASTRY, 'cuisinier', 'pizzaiolo', 'epicier'), 'emballage'),
  T(S('monemballage', 'Mon Emballage', 'mon-emballage.com', 'Emballages alimentaires et vente à emporter', FOOD, 'commerce'), 'emballage'),
  S('gammedeschefs', 'Gamme des Chefs', 'gammedeschefs.com', 'Surgelés et traiteur haut de gamme (Rungis)', ...KITCHEN, ...PASTRY),
  S('monin', 'Monin', 'monin.fr', 'Sirops, sauces et purées pour bars et coffee shops', ...DRINKS, 'glacier', 'patissier'),
  S('lavazza', 'Lavazza', 'lavazza.fr', 'Café et machines pour les pros', ...DRINKS, 'boulanger', 'patissier'),
  S('illy', 'illy', 'illy.com', 'Café et équipement pour bars et restaurants', ...DRINKS),
  S('nespressopro', 'Nespresso Professional', 'nespresso.com', 'Café en capsules et machines pour entreprises', ...DRINKS, 'commerce', 'services', 'coiffeur', 'estheticien'),
  S('routin1883', '1883 Maison Routin', '1883.com', 'Sirops pour bartenders et baristas', ...DRINKS),
  // Spécialités : casher, halal, bio, cuisines du monde
  T(S('dkmarket', 'DK Market', 'dkmarket.fr', 'Épicerie fine casher, livraison France et Europe', FOOD), 'casher'),
  T(S('miamland', 'Miamland', 'miamland.com', 'Grossiste en ligne avec un rayon casher', FOOD), 'casher', 'halal'),
  T(S('houra', 'Houra', 'houra.fr', 'Rayons casher et halal livrés', FOOD), 'casher', 'halal'),
  T(S('nasrya', 'Nasrya', 'nasrya.fr', 'Viandes halal pour la restauration (Île-de-France)', 'boucher', 'cuisinier', 'traiteur', 'pizzaiolo'), 'halal'),
  T(S('relaisvert', 'Relais Vert', 'relais-vert.com', 'Grossiste 100 % bio : frais, surgelé, épicerie, vins', FOOD), 'bio'),
  T(S('pronatura', 'Pronatura', 'pronatura.com', 'Fruits et légumes bio', FOOD), 'bio'),
  T(S('scal', 'SCAL', 'scal.fr', 'Farines italiennes, pâtons et produits pour pizzerias', 'pizzaiolo', 'cuisinier', 'traiteur'), 'italien'),
  T(S('tangfreres', 'Tang Frères', 'tangfreres.fr', 'Épicerie asiatique et produits du monde', 'cuisinier', 'traiteur', 'epicier'), 'asiatique'),
  T(S('kawa', 'Kawa CHR', 'chr.kawa.fr', 'Matériel pour la restauration asiatique', 'cuisinier', 'traiteur', 'hotellerie'), 'asiatique'),
  // Beauté
  S('produo', 'Pro-Duo', 'pro-duo.fr', 'Grossiste coiffure et esthétique', ...HAIR, 'estheticien'),
  S('gouiran', 'Gouiran Beauté', 'gouiran-beaute.com', 'Coiffure, barbier et esthétique : 15 000 références', ...HAIR, 'estheticien'),
  S('boutiqueducoiffeur', 'La Boutique du Coiffeur', 'laboutiqueducoiffeur.com', 'Produits et matériel de coiffure', ...HAIR),
  S('plateformecoiffeur', 'La Plateforme du Coiffeur', 'laplateformeducoiffeur.com', 'Grossiste de grandes marques de coiffure', ...HAIR),
  S('coiffidis', 'COIFF\'idis', 'coiffidis.fr', 'Produits et matériel de coiffure et d\'esthétique', ...HAIR, 'estheticien'),
  S('maneliss', 'Maneliss', 'maneliss.com', 'Matériel et mobilier de salon et de barbier', ...HAIR),
  S('dimepar', 'Dimepar', 'dimepar.com', 'Produits, matériel et mobilier coiffure et esthétique', ...HAIR, 'estheticien'),
  S('peggysage', 'Peggy Sage', 'peggysage.com', 'Ongles, soins et maquillage pour les instituts', 'estheticien'),
  S('tattoostock', 'Tattoo Stock Supplies', 'tattoostocksupplies.com', 'Matériel de tatouage', 'tatoueur'),
  S('jesuiscoiffeur', 'Jesuiscoiffeur.com', 'jesuiscoiffeur.com', 'Produits de coiffure et d\'esthétique pour les pros', ...HAIR, 'estheticien'),
  S('nordictattoo', 'Nordic Tattoo Supplies', 'nordictattoosupplies.com', 'Encres, aiguilles et accessoires de tatouage', 'tatoueur'),
  S('tattoox', 'Tattoox Shop', 'shop.tattoox.com', 'Machines, encres et aiguilles de tatouage', 'tatoueur'),
  S('sodif', 'Sodif', 'sodif-fleurs.fr', 'Grossiste en fleurs pour fleuristes', 'fleuriste'),
  S('florset', 'Flor Set', 'florset.com', 'Fournitures pour fleuristes', 'fleuriste'),
  // Bâtiment
  S('cedeo', 'Cedeo', 'cedeo.fr', 'Sanitaire, chauffage et plomberie', ...PLUMB),
  S('tereva', 'Téréva', 'tereva.fr', 'Sanitaire, plomberie, génie climatique', ...PLUMB, 'electricien'),
  S('richardson', 'Richardson', 'richardson.fr', 'Sanitaire, chauffage et électricité', ...PLUMB, 'electricien'),
  S('fransbonhomme', 'Frans Bonhomme', 'fransbonhomme.fr', 'Tubes, raccords et canalisations', ...PLUMB, 'macon', 'paysagiste'),
  S('rexel', 'Rexel', 'rexel.fr', 'Matériel électrique', 'electricien', 'chauffagiste'),
  S('sonepar', 'Sonepar', 'sonepar.fr', 'Matériel électrique pour les installateurs', 'electricien'),
  S('cged', 'CGED', 'cged.fr', 'Matériel électrique et génie climatique', 'electricien', 'chauffagiste'),
  S('yesss', 'Yesss Électrique', 'yesss.fr', 'Distributeur de matériel électrique', 'electricien'),
  S('pointp', 'Point.P', 'pointp.fr', 'Matériaux de construction', ...BUILD),
  S('gedimat', 'Gedimat', 'gedimat.fr', 'Matériaux et bricolage pour les pros', ...BUILD),
  S('bigmat', 'BigMat', 'bigmat.fr', 'Négoce de matériaux', ...BUILD),
  S('plateforme', 'La Plateforme du Bâtiment', 'laplateforme.com', 'Matériaux et outillage pour les pros', ...BUILD),
  S('dispano', 'Dispano', 'dispano.fr', 'Bois, panneaux et menuiserie', 'menuisier', 'couvreur', 'carreleur'),
  S('lariviere', 'Larivière', 'lariviere.fr', 'Couverture et façade', 'couvreur'),
  S('asturienne', 'Asturienne', 'asturienne.fr', 'Couverture, zinguerie et étanchéité', 'couvreur'),
  S('tollens', 'Tollens', 'tollens.com', 'Peintures et revêtements professionnels', 'peintre'),
  S('zolpan', 'Zolpan', 'zolpan.fr', 'Peintures pour professionnels', 'peintre'),
  S('wurth', 'Würth', 'wurth.fr', 'Fixations, outillage et consommables', ...BUILD, 'garagiste'),
  S('prolians', 'Prolians', 'prolians.fr', 'Quincaillerie, outillage et EPI', ...BUILD, 'garagiste'),
  S('bricozor', 'Bricozor', 'bricozor.com', 'Quincaillerie et serrurerie', 'serrurier', 'menuisier'),
  S('leroymerlin', 'Leroy Merlin', 'leroymerlin.fr', 'Bricolage, matériaux et jardin', ...BUILD, 'nettoyage'),
  S('castorama', 'Castorama', 'castorama.fr', 'Bricolage et matériaux', ...BUILD),
  S('bricodepot', 'Brico Dépôt', 'bricodepot.fr', 'Matériaux et outillage à prix dépôt', ...BUILD),
  S('manomano', 'ManoMano Pro', 'manomano.fr', 'Bricolage et outillage en ligne', ...BUILD, 'garagiste'),
  S('espaceemeraude', 'Espace Emeraude', 'espace-emeraude.com', 'Motoculture et matériel de jardin', 'paysagiste'),
  S('autodistribution', 'Autodistribution', 'autodistribution.fr', 'Pièces auto, 350 magasins', 'garagiste'),
  S('misterauto', 'Mister-Auto', 'mister-auto.com', 'Pièces auto en ligne', 'garagiste'),
  S('oscaro', 'Oscaro', 'oscaro.com', 'Pièces auto en ligne', 'garagiste'),
  S('trodo', 'Trodo', 'trodo.fr', 'Pièces et accessoires auto en ligne', 'garagiste'),
  S('piecesetpneus', 'Pièces et Pneus', 'piecesetpneus.com', 'Pièces auto, pneus et outillage', 'garagiste'),
  S('cartercash', 'Carter-Cash', 'carter-cash.com', 'Pièces auto, retrait en 1 h', 'garagiste'),
  S('facom', 'Facom', 'facom.fr', 'Outillage professionnel', 'garagiste', ...BUILD),
  // Services, commerce, fournitures
  S('arsilom', 'Arsilom', 'arsilom.com', 'Produits d\'entretien professionnels', 'nettoyage', 'hotellerie', 'aide_domicile'),
  S('orapi', 'Orapi', 'orapi.com', 'Hygiène et maintenance', 'nettoyage', 'hotellerie', 'garagiste'),
  S('manutan', 'Manutan', 'manutan.fr', 'Équipements et fournitures pour les entreprises', '*'),
  S('lyreco', 'Lyreco', 'lyreco.com', 'Fournitures de bureau et d\'hygiène', '*'),
  S('bruneau', 'Bruneau', 'bruneau.fr', 'Fournitures et mobilier de bureau', 'commerce', 'services', 'hotellerie'),
  S('amazonbusiness', 'Amazon Business', 'amazon.fr', 'Achats professionnels en ligne', '*'),
];

/** Adresse ouverte par « Commander » (l'app du fournisseur la prend si elle est installée). */
export function catalogUrl(s: CatalogSupplier): string {
  if (s.key === 'amazonbusiness') return 'https://business.amazon.fr';
  return `https://${s.domain.split('.').length > 2 ? s.domain : `www.${s.domain}`}`;
}

/** Logo (favicon du site) pour une adresse ou un domaine. */
export function logoUrl(site: string): string | null {
  const host = site.replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ? `https://www.google.com/s2/favicons?domain=${host}&sz=128` : null;
}

/** Seules les adresses https sont acceptées (pas de javascript:, tel:, etc.). */
export function safeWebsite(raw: string): string {
  const v = raw.trim();
  if (!v) return '';
  const url = /^https?:\/\//i.test(v) ? v.replace(/^http:/i, 'https:') : `https://${v}`;
  return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(url) && url.length <= 300 ? url : '';
}

/** Fournisseurs adaptés aux métiers, les plus spécifiques d'abord. */
export function suppliersFor(trades: string[]): CatalogSupplier[] {
  const families = new Set<TradeFamily>(TRADES.filter((t) => trades.includes(t.key)).map((t) => t.family));
  const score = (s: CatalogSupplier) =>
    s.for.some((f) => trades.includes(f)) ? 2 : s.for.some((f) => families.has(f as TradeFamily)) ? 1 : s.for.includes('*') ? 0 : -1;
  return SUPPLIER_CATALOG.map((s) => ({ s, k: score(s) })).filter((x) => x.k >= 0)
    .sort((a, b) => b.k - a.k || a.s.name.localeCompare(b.s.name, 'fr')).map((x) => x.s);
}
