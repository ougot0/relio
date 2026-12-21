/** Cuissons courantes proposées en un geste (valeurs indicatives, à ajuster selon le four). */
export interface Cuisson { title: string; t: string; d: string; four: string; coeur?: string; repere?: string; emoji?: string }

export const CUISSONS_PATISSERIE: Cuisson[] = [
  { title: 'Pâte à choux (choux, éclairs)', t: '170 °C', d: '30 à 35 min', four: 'Ventilé', repere: 'Bien doré, sec ; ne pas ouvrir le four les 20 premières minutes' },
  { title: 'Fond de tarte pâte sucrée (à blanc)', t: '160 °C', d: '15 à 20 min', four: 'Ventilé', repere: 'Doré uniforme' },
  { title: 'Pâte brisée à blanc', t: '180 °C', d: '20 min avec poids + 5 à 10 min sans', four: 'Ventilé', repere: 'Fond sec et doré' },
  { title: 'Pâte feuilletée', t: '180 à 200 °C', d: '25 à 35 min', four: 'Ventilé', repere: 'Bien développée, dorée à cœur' },
  { title: 'Croissants et viennoiseries', t: '170 °C', d: '16 à 18 min', four: 'Ventilé', repere: 'Doré, feuilletage sec' },
  { title: 'Brioche en moule', t: '160 °C', d: '25 à 30 min (individuelles 12 à 15 min)', four: 'Ventilé', coeur: '92 °C', repere: 'Dorée, sonne creux' },
  { title: 'Baguette / pain', t: '240 °C', d: '20 à 25 min', four: 'Sole avec buée', coeur: '96 °C', repere: 'Croûte dorée, sonne creux' },
  { title: 'Génoise', t: '180 °C', d: '20 à 25 min', four: 'Ventilé', repere: 'Reprend sa forme sous le doigt' },
  { title: 'Biscuit joconde', t: '220 °C', d: '6 à 8 min', four: 'Ventilé', repere: 'Légèrement doré, souple' },
  { title: 'Biscuit cuillère', t: '190 °C', d: '8 à 10 min', four: 'Ventilé', repere: 'Blond' },
  { title: 'Dacquoise', t: '170 °C', d: '20 à 25 min', four: 'Ventilé', repere: 'Dorée, se décolle facilement' },
  { title: 'Macarons', t: '150 °C', d: '12 à 14 min', four: 'Ventilé', repere: 'Collerette, ne colle plus au papier' },
  { title: 'Meringue française (sèche)', t: '90 à 100 °C', d: '1 h 30 à 2 h', four: 'Ventilé', repere: 'Sèche et cassante' },
  { title: 'Financiers', t: '180 °C', d: '10 à 12 min', four: 'Ventilé', repere: 'Bords dorés' },
  { title: 'Madeleines', t: '210 °C puis 180 °C', d: '8 à 10 min', four: 'Ventilé', repere: 'Bosse formée, dorées' },
  { title: 'Cookies', t: '170 °C', d: '10 à 12 min', four: 'Ventilé', repere: 'Bords dorés, centre encore tendre' },
  { title: 'Cake', t: '160 °C', d: '45 à 55 min', four: 'Ventilé', coeur: '95 °C', repere: 'La lame ressort sèche' },
  { title: 'Fondant au chocolat individuel', t: '200 °C', d: '6 à 8 min', four: 'Ventilé', repere: 'Croûte formée, cœur coulant' },
  { title: 'Crème brûlée', t: '95 à 100 °C', d: '45 à 60 min', four: 'Ventilé', coeur: '82 °C', repere: 'Prise, tremblote légèrement au centre' },
  { title: 'Cheesecake', t: '150 °C', d: '50 à 60 min au bain-marie', four: 'Statique', repere: 'Bords pris, centre tremblotant' },
  { title: 'Tarte aux pommes', t: '180 °C', d: '35 à 40 min', four: 'Ventilé', repere: 'Pommes fondantes et caramélisées' },
  { title: 'Crumble', t: '170 °C', d: '15 à 20 min', four: 'Ventilé', repere: 'Doré et croustillant' },
];

export const CUISSONS_CUISINE: Cuisson[] = [
  { title: 'Rôti de bœuf', t: '220 °C (saisie) puis 180 °C', d: '15 min par 500 g', four: 'Ventilé', coeur: '52 °C saignant · 57 °C à point', repere: 'Repos 10 min sous papier' },
  { title: 'Poulet entier (1,5 kg)', t: '180 °C', d: '1 h 15 à 1 h 30', four: 'Ventilé', coeur: '74 °C', repere: 'Le jus qui s\u2019écoule est clair' },
  { title: 'Magret de canard', t: '200 °C après saisie côté peau', d: '8 à 10 min', four: 'Ventilé', coeur: '54 à 56 °C', repere: 'Repos 5 min' },
  { title: 'Pavé de saumon', t: '180 °C', d: '10 à 12 min', four: 'Ventilé', coeur: '48 à 52 °C', repere: 'Chair nacrée' },
  { title: 'Effiloché de porc', t: '140 °C', d: '4 à 5 h', four: 'Ventilé, couvert', coeur: '90 °C', repere: 'Se défait à la fourchette' },
  { title: 'Pommes de terre rôties', t: '200 °C', d: '35 à 45 min', four: 'Ventilé', repere: 'Dorées, fondantes à cœur' },
  { title: 'Légumes rôtis', t: '200 °C', d: '25 à 35 min', four: 'Ventilé', repere: 'Tendres, bords caramélisés' },
  { title: 'Gratin dauphinois', t: '160 °C', d: '1 h à 1 h 15', four: 'Ventilé', repere: 'La lame entre sans résistance' },
  { title: 'Quiche', t: '180 °C', d: '30 à 35 min', four: 'Ventilé', coeur: '75 °C', repere: 'Appareil pris, doré' },
  { title: 'Lasagnes', t: '180 °C', d: '35 à 45 min', four: 'Ventilé', coeur: '75 °C', repere: 'Gratiné, bouillonne sur les bords' },
  { title: 'Riz basmati', t: 'Ébullition', d: '10 à 12 min + 5 min de repos', four: 'Casserole', repere: 'Grain tendre, non collant' },
  { title: 'Pâtes sèches', t: 'Ébullition salée', d: 'Selon le paquet, 1 min de moins pour al dente', four: 'Casserole' },
  { title: 'Œufs (mollet / dur)', t: 'Eau bouillante', d: '6 min mollet · 9 à 10 min dur', four: 'Casserole', repere: 'Refroidir aussitôt dans l\u2019eau glacée' },
];

/** Contenu de fiche (catégorie « cuissons ») pour une cuisson. */
export function cuissonContent(c: Cuisson) {
  const fields: Record<string, string> = { 'Température': c.t, 'Durée': c.d, 'Four': c.four };
  if (c.coeur) fields['Température à cœur'] = c.coeur;
  if (c.repere) fields['Repère'] = c.repere;
  return { text: 'Valeurs indicatives : à ajuster selon votre four.', fields };
}
