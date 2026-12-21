// Emojis produits (couleur, natifs iOS) : choix manuel ou suggestion d'après le nom.

import type { TradeFamily } from '../trades';

/** `families` : familles de métiers pour lesquelles le groupe est mis en avant (vide = commun). */
export const EMOJI_GROUPS: { label: string; items: string[]; families?: TradeFamily[] }[] = [
  { label: 'Boulangerie & viennoiserie', families: ['alimentation'], items: ['🥐', '🥖', '🍞', '🥯', '🥨', '🫓', '🧇', '🥞', '🫔', '🌯', '🥪', '🌮'] },
  { label: 'Pâtisserie & desserts', families: ['alimentation'], items: ['🎂', '🍰', '🧁', '🥧', '🍮', '🍩', '🍪', '🍫', '🍬', '🍭', '🍯', '🍨', '🍧', '🍦', '🥮', '🍡', '🧈', '🍥'] },
  { label: 'Fruits', families: ['alimentation'], items: ['🍓', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍎', '🍏', '🍐', '🍊', '🍋', '🍋‍🟩', '🍌', '🍉', '🍇', '🫐', '🍈', '🫒', '🌰', '🥜', '🫘'] },
  { label: 'Légumes & herbes', families: ['alimentation'], items: ['🥕', '🌽', '🌶️', '🫑', '🥒', '🥬', '🥦', '🧄', '🧅', '🍄', '🍄‍🟫', '🥔', '🍠', '🍆', '🍅', '🥑', '🫛', '🫚', '🌿', '🌱', '🍃', '🥗'] },
  { label: 'Viandes, poissons & œufs', families: ['alimentation'], items: ['🥩', '🍗', '🍖', '🥓', '🌭', '🍔', '🐟', '🐠', '🦐', '🦞', '🦀', '🦑', '🐙', '🦪', '🍣', '🍤', '🥚', '🍳', '🐓', '🐄', '🐖', '🐑'] },
  { label: 'Crèmerie & épicerie', families: ['alimentation'], items: ['🥛', '🧀', '🧈', '🍚', '🍝', '🍜', '🍲', '🥣', '🥫', '🧂', '🫙', '🌾', '🍛', '🥘', '🫕', '🥟', '🥠', '🍱', '🍙', '🍘', '🧆', '🍕', '🍟', '🥙'] },
  { label: 'Boissons', families: ['alimentation'], items: ['☕', '🍵', '🫖', '🧋', '🥤', '🧃', '🧉', '🍶', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🍾', '💧', '🧊', '🫗', '🍼'] },
  { label: 'Cuisine & matériel', families: ['alimentation'], items: ['🔪', '🍴', '🥄', '🥢', '🍽️', '🥡', '🫕', '🧑‍🍳', '🧺', '🧽', '🧼', '🧴', '🧻', '🧯', '🌡️', '⚖️', '⏲️', '🧤', '🛒', '📦', '🏷️', '🧾'] },
  { label: 'Plomberie & outillage', families: ['batiment'], items: ['🔧', '🔩', '🪛', '🔨', '🪚', '🛠️', '⚙️', '🧰', '🪜', '🚿', '🛁', '🚽', '🚰', '🪠', '🔥', '⚡', '🔌', '🧱', '🪣', '📏', '📐', '🦺'] },
  { label: 'Beauté & soins', families: ['beaute'], items: ['💇', '💇‍♂️', '💈', '💅', '💄', '💋', '🧴', '🪮', '✂️', '🪒', '🧖', '💆', '🪞', '🫧', '💍', '👄', '👁️', '🧔', '👱', '🌸', '🕯️', '🛁'] },
  { label: 'Tatouage & art', families: ['beaute'], items: ['🖋️', '✒️', '🖊️', '🎨', '🐉', '🌹', '💀', '⚓', '🦋', '🐍', '🗡️', '🕊️', '☯️', '🌙', '⭐', '🔥'] },
  { label: 'Fleurs & jardin', families: ['beaute', 'batiment'], items: ['💐', '🌹', '🌷', '🌺', '🌻', '🌼', '🪻', '🪷', '🥀', '🏵️', '🪴', '🌳', '🌲', '🌴', '🌵', '🍀', '🌱', '🍁', '🪵', '🪨', '🐝', '🐞', '🚜', '⛲'] },
  { label: 'Bâtiment & chantier', families: ['batiment'], items: ['🏗️', '🧱', '🪨', '🪵', '🏠', '🏢', '🏚️', '🪟', '🚪', '🛏️', '🎨', '🖌️', '🖍️', '🪜', '📏', '📐', '🦺', '⛑️', '👷', '🔦', '💡', '🔌', '🔋', '⚡', '🔥', '❄️', '🌡️', '🔑', '🗝️', '🔒', '🔓', '🏘️', '⛏️', '🪓', '🧲', '🛞'] },
  { label: 'Auto & mécanique', families: ['batiment'], items: ['🚗', '🚙', '🚐', '🚚', '🛻', '🚛', '🏍️', '🛵', '🚲', '🛞', '⛽', '🛢️', '🔋', '🔧', '🔩', '⚙️', '🚘', '🚨', '🏁', '🪫'] },
  { label: 'Hôtel & accueil', families: ['services'], items: ['🛎️', '🛏️', '🧳', '🗝️', '🔑', '🏨', '🛌', '🚪', '☎️', '📞', '💳', '🧾', '🍽️', '🥐', '☕', '🛁', '🧺', '🪥', '🏊', '🅿️'] },
  { label: 'Nettoyage & entretien', families: ['services'], items: ['🧹', '🧽', '🧼', '🧴', '🪣', '🫧', '🧤', '🗑️', '♻️', '🪟', '🚿', '🧻', '🪠', '😷', '🥽', '🦠'] },
  { label: 'Commerce & mode', families: ['services', 'alimentation'], items: ['🛍️', '🏷️', '💳', '🧾', '💶', '🎁', '👗', '👕', '👖', '👔', '🧥', '👟', '👠', '👜', '👛', '🎒', '💍', '⌚', '🕶️', '👓', '🧣', '🧢', '🛒', '📦'] },
  { label: 'Aide & soin à domicile', families: ['services'], items: ['🏡', '🧓', '👵', '👴', '🩹', '💊', '🩺', '🦽', '🦯', '🥣', '🛏️', '📞', '❤️', '🤝', '🚶', '🗓️'] },
  { label: 'Divers', items: ['📋', '📝', '📌', '⭐', '❤️', '✅', '⚠️', '❄️', '🎁', '🎉', '🌸', '🌻', '🍂', '🎄', '🎃', '🐣'] },
];

/** Mots-clés → emoji (ordre = priorité, mots les plus précis d'abord). */
const KEYWORDS: [string[], string][] = [
  [['pain au chocolat', 'chocolatine', 'croissant', 'viennoiserie', 'brioche'], '🥐'],
  [['baguette', 'ficelle', 'tradition'], '🥖'],
  [['pain de mie', 'pain'], '🍞'],
  [['bagel'], '🥯'], [['bretzel'], '🥨'], [['gaufre'], '🧇'], [['crêpe', 'crepe', 'pancake'], '🥞'],
  [['sandwich', 'croque'], '🥪'], [['wrap', 'burrito'], '🌯'], [['tacos', 'taco'], '🌮'],
  [['cupcake', 'muffin'], '🧁'], [['cheesecake', 'entremet', 'fraisier', 'opéra', 'opera', 'gâteau', 'gateau', 'cake'], '🍰'],
  [['anniversaire', 'pièce montée'], '🎂'], [['tarte', 'tartelette', 'quiche', 'tourte'], '🥧'],
  [['flan', 'crème brûlée', 'creme brulee', 'crème caramel', 'panna cotta'], '🍮'],
  [['donut', 'beignet'], '🍩'], [['cookie', 'biscuit', 'sablé', 'sable', 'financier', 'madeleine', 'macaron'], '🍪'],
  [['chocolat', 'cacao', 'ganache', 'praliné', 'praline'], '🍫'], [['bonbon', 'confiserie', 'guimauve'], '🍬'],
  [['miel'], '🍯'], [['glace', 'sorbet', 'gelato'], '🍨'], [['beurre'], '🧈'],
  [['fraise'], '🍓'], [['framboise', 'cerise', 'griotte'], '🍒'], [['pêche', 'peche', 'abricot', 'nectarine'], '🍑'],
  [['mangue'], '🥭'], [['ananas'], '🍍'], [['coco'], '🥥'], [['kiwi'], '🥝'], [['pomme'], '🍎'], [['poire'], '🍐'],
  [['orange', 'clémentine', 'clementine', 'mandarine'], '🍊'], [['citron vert', 'lime'], '🍋‍🟩'], [['citron', 'yuzu'], '🍋'],
  [['banane'], '🍌'], [['pastèque', 'pasteque', 'melon'], '🍉'], [['raisin'], '🍇'], [['myrtille', 'cassis'], '🫐'],
  [['olive'], '🫒'], [['châtaigne', 'chataigne', 'marron'], '🌰'], [['cacahuète', 'cacahuete', 'noisette', 'amande', 'noix', 'pistache'], '🥜'],
  [['carotte'], '🥕'], [['maïs', 'mais'], '🌽'], [['piment'], '🌶️'], [['poivron'], '🫑'], [['concombre', 'cornichon', 'courgette'], '🥒'],
  [['salade', 'laitue', 'épinard', 'epinard', 'chou'], '🥬'], [['brocoli'], '🥦'], [['ail'], '🧄'], [['oignon', 'échalote', 'echalote'], '🧅'],
  [['champignon', 'cèpe', 'girolle'], '🍄‍🟫'], [['pomme de terre', 'patate', 'frite'], '🥔'], [['aubergine'], '🍆'], [['tomate'], '🍅'],
  [['avocat', 'guacamole'], '🥑'], [['petit pois', 'haricot'], '🫛'], [['gingembre'], '🫚'], [['basilic', 'menthe', 'persil', 'herbe', 'thym', 'coriandre'], '🌿'],
  [['steak', 'bœuf', 'boeuf', 'viande', 'entrecôte', 'entrecote'], '🥩'], [['poulet', 'volaille', 'dinde'], '🍗'], [['agneau', 'côte', 'cote'], '🍖'],
  [['bacon', 'lardon', 'jambon'], '🥓'], [['saucisse', 'hot dog', 'hot-dog'], '🌭'], [['burger', 'hamburger'], '🍔'],
  [['saumon', 'thon', 'poisson', 'cabillaud', 'bar'], '🐟'], [['crevette', 'gambas'], '🦐'], [['homard', 'langouste'], '🦞'], [['crabe'], '🦀'],
  [['calamar', 'encornet'], '🦑'], [['poulpe'], '🐙'], [['huître', 'huitre', 'moule'], '🦪'], [['sushi', 'maki'], '🍣'],
  [['œuf', 'oeuf', 'omelette'], '🥚'], [['lait', 'crème', 'creme'], '🥛'], [['fromage', 'mozzarella', 'parmesan', 'comté', 'comte', 'emmental'], '🧀'],
  [['riz', 'risotto'], '🍚'], [['pâtes', 'pates', 'spaghetti', 'tagliatelle', 'lasagne'], '🍝'], [['ramen', 'nouille'], '🍜'], [['soupe', 'velouté', 'veloute', 'bouillon'], '🍲'],
  [['céréale', 'cereale', 'granola', 'muesli', 'porridge'], '🥣'], [['conserve'], '🥫'], [['sel', 'poivre', 'épice', 'epice'], '🧂'],
  [['farine', 'blé', 'ble', 'semoule'], '🌾'], [['sucre', 'confiture'], '🫙'], [['curry'], '🍛'], [['raviole', 'ravioli', 'gyoza'], '🥟'],
  [['falafel'], '🧆'], [['pizza'], '🍕'], [['kebab'], '🥙'],
  [['café', 'cafe', 'espresso', 'expresso', 'latte', 'cappuccino'], '☕'], [['thé', 'the', 'matcha', 'infusion'], '🍵'], [['bubble', 'boba'], '🧋'],
  [['soda', 'smoothie', 'milkshake', 'frappé', 'frappe'], '🥤'], [['jus'], '🧃'], [['vin'], '🍷'], [['cocktail', 'mojito'], '🍹'], [['bière', 'biere'], '🍺'],
  [['champagne'], '🍾'], [['eau'], '💧'], [['glaçon', 'glacon'], '🧊'],
  [['couteau'], '🔪'], [['nettoyage', 'éponge', 'eponge'], '🧽'], [['savon', 'désinfectant', 'desinfectant'], '🧼'], [['emballage', 'carton', 'boîte', 'boite'], '📦'],
  [['clé', 'cle', 'serrage'], '🔧'], [['vis', 'boulon', 'écrou', 'ecrou'], '🔩'], [['tournevis'], '🪛'], [['marteau'], '🔨'], [['scie'], '🪚'],
  [['douche'], '🚿'], [['baignoire'], '🛁'], [['wc', 'toilette'], '🚽'], [['robinet', 'mitigeur', 'fuite'], '🚰'], [['ventouse', 'débouchage', 'debouchage'], '🪠'],
  [['chaudière', 'chaudiere', 'chauffe-eau', 'chauffage'], '🔥'],
  // Beauté, fleurs, bâtiment, auto, hôtellerie, commerce…
  [['coupe', 'brushing', 'coiffure', 'shampoing', 'shampooing'], '💇'], [['coloration', 'couleur', 'mèche', 'meche', 'balayage'], '🎨'],
  [['barbe', 'rasage', 'rasoir'], '🪒'], [['manucure', 'vernis', 'ongle', 'pédicure', 'pedicure'], '💅'], [['maquillage', 'rouge à lèvres'], '💄'],
  [['massage'], '💆'], [['soin visage', 'gommage', 'masque'], '🧖'], [['tatouage', 'tattoo', 'encre'], '🖋️'], [['piercing', 'bijou', 'bague'], '💍'],
  [['bouquet', 'composition'], '💐'], [['rose'], '🌹'], [['tulipe'], '🌷'], [['orchidée', 'orchidee', 'hibiscus'], '🌺'], [['tournesol'], '🌻'],
  [['plante', 'pot'], '🪴'], [['arbre', 'haie', 'élagage', 'elagage'], '🌳'], [['sapin'], '🌲'], [['gazon', 'pelouse', 'semis'], '🌱'], [['tondeuse'], '🚜'],
  [['ampoule', 'éclairage', 'eclairage', 'luminaire', 'spot'], '💡'], [['prise', 'câble', 'cable', 'fil'], '🔌'], [['disjoncteur', 'tableau électrique'], '⚡'],
  [['peinture', 'enduit', 'lasure'], '🎨'], [['pinceau', 'rouleau'], '🖌️'], [['brique', 'parpaing', 'mur'], '🧱'], [['ciment', 'béton', 'beton', 'mortier', 'carrelage', 'faïence', 'faience'], '🪨'],
  [['bois', 'planche', 'parquet', 'poutre'], '🪵'], [['fenêtre', 'fenetre', 'vitre'], '🪟'], [['porte'], '🚪'], [['serrure', 'cylindre', 'verrou'], '🔒'], [['double', 'badge'], '🔑'],
  [['échelle', 'echelle', 'échafaudage', 'echafaudage'], '🪜'], [['tuile', 'toiture', 'toit', 'gouttière', 'gouttiere'], '🏠'], [['casque', 'harnais'], '⛑️'],
  [['voiture', 'véhicule', 'vehicule', 'auto'], '🚗'], [['camion', 'utilitaire'], '🚚'], [['moto', 'scooter'], '🏍️'], [['pneu', 'roue'], '🛞'],
  [['vidange', 'huile'], '🛢️'], [['batterie'], '🔋'], [['carburant', 'essence', 'gasoil'], '⛽'], [['frein', 'plaquette', 'courroie', 'moteur'], '⚙️'],
  [['chambre', 'lit', 'drap', 'literie'], '🛏️'], [['valise', 'bagage'], '🧳'], [['réception', 'reception', 'accueil'], '🛎️'], [['linge', 'serviette'], '🧺'],
  [['balai', 'ménage', 'menage', 'aspirateur'], '🧹'], [['seau', 'serpillière', 'serpilliere'], '🪣'], [['poubelle', 'déchet', 'dechet'], '🗑️'], [['gant'], '🧤'],
  [['robe'], '👗'], [['tee-shirt', 't-shirt', 'chemise', 'pull', 'vêtement', 'vetement'], '👕'], [['pantalon', 'jean'], '👖'], [['chaussure', 'basket'], '👟'],
  [['sac'], '👜'], [['lunettes'], '🕶️'], [['montre'], '⌚'], [['cadeau'], '🎁'], [['étiquette', 'etiquette', 'promo'], '🏷️'],
  [['whisky', 'rhum', 'cognac', 'armagnac', 'gin', 'vodka'], '🥃'], [['spritz', 'margarita'], '🍸'], [['saké', 'sake'], '🍶'],
  [['médicament', 'medicament', 'pilulier'], '💊'], [['pansement'], '🩹'], [['fauteuil roulant'], '🦽'], [['électrique', 'electrique'], '⚡'], [['tuyau', 'raccord', 'joint', 'pvc', 'cuivre'], '🔧'],
];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Suggère un emoji d'après le nom (mot entier, accents ignorés). */
export function suggestEmoji(name: string): string | null {
  const n = ` ${norm(name).replace(/[^a-z0-9]+/g, ' ')} `;
  for (const [words, e] of KEYWORDS) {
    if (words.some((w) => { const k = norm(w).replace(/[^a-z0-9]+/g, ' ').trim(); return n.includes(` ${k} `) || n.includes(` ${k}s `) || n.includes(` ${k}x `); })) return e;
  }
  return null;
}

export const ALL_EMOJIS = [...new Set(EMOJI_GROUPS.flatMap((g) => g.items))];

/** Groupes triés : ceux des familles de l'entreprise d'abord, puis les communs, puis les autres. */
export function emojiGroupsFor(families: TradeFamily[]) {
  const rank = (g: (typeof EMOJI_GROUPS)[number]) => (!g.families ? 1 : g.families.some((f) => families.includes(f)) ? 0 : 2);
  return [...EMOJI_GROUPS].sort((a, b) => rank(a) - rank(b));
}

import { suggestPastry } from './pastryIcons';

/** Icône suggérée : d'abord les icônes pâtisserie Relio (plus précises), sinon un emoji. */
export function suggestIcon(name: string): string | null {
  return suggestPastry(name) ?? suggestEmoji(name);
}
