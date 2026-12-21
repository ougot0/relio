// Emojis produits (couleur, natifs iOS) : choix manuel ou suggestion d'après le nom.

export const EMOJI_GROUPS: { label: string; items: string[] }[] = [
  { label: 'Boulangerie & viennoiserie', items: ['🥐', '🥖', '🍞', '🥯', '🥨', '🫓', '🧇', '🥞', '🫔', '🌯', '🥪', '🌮'] },
  { label: 'Pâtisserie & desserts', items: ['🎂', '🍰', '🧁', '🥧', '🍮', '🍩', '🍪', '🍫', '🍬', '🍭', '🍯', '🍨', '🍧', '🍦', '🥮', '🍡', '🧈', '🍥'] },
  { label: 'Fruits', items: ['🍓', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍎', '🍏', '🍐', '🍊', '🍋', '🍋‍🟩', '🍌', '🍉', '🍇', '🫐', '🍈', '🫒', '🌰', '🥜', '🫘'] },
  { label: 'Légumes & herbes', items: ['🥕', '🌽', '🌶️', '🫑', '🥒', '🥬', '🥦', '🧄', '🧅', '🍄', '🍄‍🟫', '🥔', '🍠', '🍆', '🍅', '🥑', '🫛', '🫚', '🌿', '🌱', '🍃', '🥗'] },
  { label: 'Viandes, poissons & œufs', items: ['🥩', '🍗', '🍖', '🥓', '🌭', '🍔', '🐟', '🐠', '🦐', '🦞', '🦀', '🦑', '🐙', '🦪', '🍣', '🍤', '🥚', '🍳', '🐓', '🐄', '🐖', '🐑'] },
  { label: 'Crèmerie & épicerie', items: ['🥛', '🧀', '🧈', '🍚', '🍝', '🍜', '🍲', '🥣', '🥫', '🧂', '🫙', '🌾', '🍛', '🥘', '🫕', '🥟', '🥠', '🍱', '🍙', '🍘', '🧆', '🍕', '🍟', '🥙'] },
  { label: 'Boissons', items: ['☕', '🍵', '🫖', '🧋', '🥤', '🧃', '🧉', '🍶', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🍾', '💧', '🧊', '🫗', '🍼'] },
  { label: 'Cuisine & matériel', items: ['🔪', '🍴', '🥄', '🥢', '🍽️', '🥡', '🫕', '🧑‍🍳', '🧺', '🧽', '🧼', '🧴', '🧻', '🧯', '🌡️', '⚖️', '⏲️', '🧤', '🛒', '📦', '🏷️', '🧾'] },
  { label: 'Plomberie & outillage', items: ['🔧', '🔩', '🪛', '🔨', '🪚', '🛠️', '⚙️', '🧰', '🪜', '🚿', '🛁', '🚽', '🚰', '🪠', '🔥', '⚡', '🔌', '🧱', '🪣', '📏', '📐', '🦺'] },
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
  [['chaudière', 'chaudiere', 'chauffe-eau', 'chauffage'], '🔥'], [['électrique', 'electrique'], '⚡'], [['tuyau', 'raccord', 'joint', 'pvc', 'cuivre'], '🔧'],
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

import { suggestPastry } from './pastryIcons';

/** Icône suggérée : d'abord les icônes pâtisserie Relio (plus précises), sinon un emoji. */
export function suggestIcon(name: string): string | null {
  return suggestPastry(name) ?? suggestEmoji(name);
}
