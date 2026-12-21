// Icônes pâtisserie dessinées pour Relio (SVG couleur). Identifiant stocké : « rl:<id> ».
// Familles paramétrées par parfum : crèmes, ganaches, pralinés, macarons, éclairs, tartes, entremets…

export const FLAVORS: Record<string, { label: string; color: string }> = {
  vanille: { label: 'vanille', color: '#F3DE97' },
  chocolat: { label: 'chocolat', color: '#5A3322' },
  lait: { label: 'chocolat au lait', color: '#8C5A3A' },
  blanc: { label: 'chocolat blanc', color: '#F4EAD2' },
  noisette: { label: 'noisette', color: '#B98552' },
  praline: { label: 'praliné', color: '#A8723F' },
  pistache: { label: 'pistache', color: '#9CC26A' },
  cafe: { label: 'café', color: '#8B5A3B' },
  caramel: { label: 'caramel', color: '#D18B3A' },
  citron: { label: 'citron', color: '#F3D94A' },
  framboise: { label: 'framboise', color: '#D8435E' },
  fraise: { label: 'fraise', color: '#E8606A' },
  fruitsrouges: { label: 'fruits rouges', color: '#B8314A' },
  mangue: { label: 'mangue', color: '#F2A93B' },
  passion: { label: 'passion', color: '#F0B52E' },
  coco: { label: 'coco', color: '#F7F3EA' },
  matcha: { label: 'matcha', color: '#84B05E' },
  violette: { label: 'violette', color: '#9B7BC8' },
  myrtille: { label: 'myrtille', color: '#4B5BA8' },
  abricot: { label: 'abricot', color: '#F0A04B' },
  rose: { label: 'rose', color: '#F2A2B8' },
  orange: { label: 'orange', color: '#F28C28' },
};

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${body}</svg>`;
const CRUST = '#D9A15B';
const GOLD = '#C9A36A';

// ── Formes
function bowlCream(color: string, topping = '') {
  return svg(`
    <ellipse cx="32" cy="56" rx="20" ry="3" fill="#000" opacity=".12"/>
    <path d="M9 31h46c0 14-10 24-23 24S9 45 9 31z" fill="#FBF8F2"/>
    <path d="M9 31h46c0 3-.3 5-1 7H10c-.7-2-1-4-1-7z" fill="#EFE8DC"/>
    <path d="M10 38h44" stroke="${GOLD}" stroke-width="1.5"/>
    <ellipse cx="32" cy="31" rx="23" ry="5" fill="${shade(color, -0.12)}"/>
    <path d="M14 31c1-9 9-14 18-14s17 5 18 14c-6 2-30 2-36 0z" fill="${color}"/>
    <path d="M24 19c2-7 11-8 13-2-4-1-6 1-6 4-3-2-5-2-7-2z" fill="${shade(color, 0.12)}"/>
    <path d="M30 13c1-3 4-4 6-2-2 0-3 1-3 3z" fill="${shade(color, 0.2)}"/>
    <ellipse cx="22" cy="25" rx="5" ry="2.5" fill="#fff" opacity=".35"/>
    ${topping}`);
}
const nuts = (c: string) => `<circle cx="40" cy="22" r="2.6" fill="${c}"/><circle cx="45" cy="26" r="2.2" fill="${shade(c, -0.15)}"/><circle cx="35" cy="20" r="1.8" fill="${shade(c, 0.1)}"/>`;
const berries = (c: string) => `<circle cx="40" cy="21" r="3.2" fill="${c}"/><circle cx="39" cy="20" r="1" fill="#fff" opacity=".5"/><path d="M40 17.5l1-2" stroke="#4E8A3A" stroke-width="1.4"/>`;
const pod = `<path d="M38 24c4-6 9-8 12-8" stroke="#3B2417" stroke-width="2.4" stroke-linecap="round"/><path d="M46 14l2 2 2-1" stroke="#7A9C4F" stroke-width="1.2" fill="none"/>`;

function ganache(color: string) {
  const steel = '#C9CED3';
  return svg(`
    <ellipse cx="32" cy="57" rx="22" ry="3" fill="#000" opacity=".12"/>
    <path d="M7 28h50c0 15-11 27-25 27S7 43 7 28z" fill="${steel}"/>
    <path d="M7 28h50c0 4-1 8-2 11-6-4-40-4-46 0-1-3-2-7-2-11z" fill="#DDE1E5"/>
    <ellipse cx="32" cy="28" rx="25" ry="6" fill="#AEB4BA"/>
    <ellipse cx="32" cy="29" rx="22" ry="4.6" fill="${color}"/>
    <ellipse cx="25" cy="27.5" rx="8" ry="1.6" fill="#fff" opacity=".35"/>
    <path d="M43 6l-8 22" stroke="#8D949B" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M35 28c-4-4-4-10 2-12 5 2 3 9-2 12z" fill="none" stroke="#A3AAB1" stroke-width="1.8"/>
    <path d="M17 33c1 3 1 6 0 8" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`);
}
function jar(color: string, lid = GOLD) {
  return svg(`
    <ellipse cx="32" cy="58" rx="16" ry="2.5" fill="#000" opacity=".12"/>
    <rect x="15" y="16" width="34" height="41" rx="8" fill="#E9EEF1" opacity=".9"/>
    <rect x="17" y="26" width="30" height="29" rx="6" fill="${color}"/>
    <rect x="17" y="26" width="30" height="5" rx="2.5" fill="${shade(color, 0.15)}"/>
    <rect x="19" y="18" width="4" height="34" rx="2" fill="#fff" opacity=".45"/>
    <rect x="13" y="9" width="38" height="9" rx="3" fill="${lid}"/>
    <rect x="13" y="13" width="38" height="1.5" fill="${shade(lid, -0.2)}"/>
    <rect x="22" y="36" width="20" height="10" rx="2" fill="#FBF8F2"/>
    <rect x="25" y="40" width="14" height="2" rx="1" fill="${GOLD}"/>`);
}
function macaron(color: string) {
  const d = shade(color, -0.12);
  return svg(`
    <ellipse cx="32" cy="55" rx="20" ry="3" fill="#000" opacity=".12"/>
    <path d="M10 40c0-6 10-9 22-9s22 3 22 9c0 7-10 12-22 12S10 47 10 40z" fill="${color}"/>
    <path d="M11 41c2 3 5 4 8 4M45 45c3 0 6-1 8-4" stroke="${d}" stroke-width="1.5" fill="none"/>
    <rect x="12" y="29" width="40" height="8" rx="4" fill="${shade(color, 0.45)}"/>
    <path d="M10 27c0-7 10-12 22-12s22 5 22 12c0 3-10 5-22 5S10 30 10 27z" fill="${color}"/>
    <path d="M10 28c3 2 6 2 9 2M45 30c3 0 6-1 9-2" stroke="${d}" stroke-width="1.5" fill="none"/>
    <ellipse cx="24" cy="20" rx="7" ry="2.5" fill="#fff" opacity=".35"/>`);
}
function eclair(color: string) {
  return svg(`
    <ellipse cx="32" cy="50" rx="26" ry="3" fill="#000" opacity=".12"/>
    <rect x="5" y="26" width="54" height="22" rx="11" fill="${CRUST}"/>
    <path d="M9 44h46" stroke="${shade(CRUST, -0.2)}" stroke-width="1.5" opacity=".5"/>
    <rect x="6" y="22" width="52" height="13" rx="6.5" fill="${color}"/>
    <rect x="12" y="24" width="22" height="3" rx="1.5" fill="#fff" opacity=".35"/>
    <path d="M44 35c0 3 1 5 0 6" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>`);
}
function tart(filling: string, topping: string) {
  const flutes = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return `<circle cx="${(32 + Math.cos(a) * 24).toFixed(1)}" cy="${(32 + Math.sin(a) * 24).toFixed(1)}" r="5" fill="${CRUST}"/>`;
  }).join('');
  return svg(`
    <circle cx="33" cy="35" r="28" fill="#000" opacity=".1"/>
    ${flutes}<circle cx="32" cy="32" r="25" fill="${CRUST}"/>
    <circle cx="32" cy="32" r="21" fill="${shade(CRUST, -0.15)}"/>
    <circle cx="32" cy="32" r="19.5" fill="${filling}"/>
    <ellipse cx="25" cy="24" rx="7" ry="3" fill="#fff" opacity=".25"/>
    ${topping}`);
}
const ring = (n: number, r: number, f: (x: number, y: number, i: number) => string) =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return f(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, i); }).join('');
const meringue = ring(8, 12, (x, y) => `<path d="M${x - 4} ${y + 3}q4-10 8 0z" fill="#FBF3E4"/><path d="M${x - 1} ${y - 3}q1-2 2 0" stroke="#D9A15B" stroke-width="1.6" fill="none"/>`) + '<path d="M28 34q4-12 8 0z" fill="#FBF3E4"/>';
const strawberries = ring(7, 12, (x, y) => `<path d="M${x} ${y + 5}c-5-2-5-9 0-9s5 7 0 9z" fill="#E33B47"/><path d="M${x - 2} ${y - 4}h4" stroke="#4E8A3A" stroke-width="1.6"/>`) + '<circle cx="32" cy="32" r="4" fill="#E33B47"/>';
const raspberries = ring(10, 13, (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#C9304E"/><circle cx="${x - 1}" cy="${y - 1}" r="1" fill="#fff" opacity=".4"/>`) + ring(5, 5, (x, y) => `<circle cx="${x}" cy="${y}" r="3.3" fill="#C9304E"/>`);
const blueberries = ring(11, 13, (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#3F4C93"/>`) + ring(6, 6, (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="#4B5BA8"/>`);
const apples = ring(12, 12, (x, y, i) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3" transform="rotate(${i * 30} ${x} ${y})" fill="#E7B65A" stroke="#C98B2E" stroke-width=".8"/>`);
const apricots = ring(7, 11, (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#F29A3E"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.6" fill="#fff" opacity=".35"/>`);
const pears = ring(6, 11, (x, y, i) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.5" transform="rotate(${i * 60 + 90} ${x} ${y})" fill="#E8DD8A" stroke="#C9B85A" stroke-width=".8"/>`);
const chocoTop = '<circle cx="32" cy="32" r="19.5" fill="#4A2A1C"/><ellipse cx="26" cy="25" rx="7" ry="3" fill="#fff" opacity=".25"/><path d="M27 37l5-10 5 10" stroke="' + GOLD + '" stroke-width="1.6" fill="none"/>';

function entremets(color: string, deco: string) {
  return svg(`
    <ellipse cx="32" cy="55" rx="24" ry="4" fill="#000" opacity=".12"/>
    <path d="M8 24v22c0 5 11 8 24 8s24-3 24-8V24z" fill="${shade(color, -0.1)}"/>
    <ellipse cx="32" cy="24" rx="24" ry="8" fill="${color}"/>
    <ellipse cx="25" cy="22" rx="10" ry="2.5" fill="#fff" opacity=".4"/>
    <path d="M14 30c0 4 1 7 0 9M48 31c0 3 1 5 0 7" stroke="${shade(color, 0.1)}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M8 47c0 4 11 7 24 7s24-3 24-7" stroke="${shade(CRUST, -0.1)}" stroke-width="3" fill="none"/>
    ${deco}`);
}

function puff(extra = '', glaze = '') {
  return svg(`
    <ellipse cx="32" cy="54" rx="20" ry="3" fill="#000" opacity=".12"/>
    <path d="M12 42c-3-14 8-26 20-26s23 12 20 26c-2 7-38 7-40 0z" fill="${CRUST}"/>
    <path d="M18 26l6 4M30 20l1 7M42 24l-5 5M22 36l5-2M40 36l-4-3" stroke="${shade(CRUST, -0.25)}" stroke-width="1.4" stroke-linecap="round"/>
    ${glaze}<ellipse cx="25" cy="24" rx="6" ry="2.5" fill="#fff" opacity=".3"/>${extra}`);
}

// ── Catalogue
export interface PastryIcon { id: string; label: string; group: string; keywords: string[]; svg: string }
const icons: PastryIcon[] = [];
const add = (id: string, label: string, group: string, keywords: string[], s: string) => icons.push({ id, label, group, keywords, svg: s });

const CREMES: [string, string][] = [['vanille', ''], ['chocolat', ''], ['lait', ''], ['blanc', ''], ['noisette', 'nuts'], ['praline', 'nuts'], ['pistache', 'pist'],
  ['cafe', ''], ['caramel', ''], ['citron', ''], ['framboise', 'berry'], ['fraise', 'berry'], ['fruitsrouges', 'berry'], ['mangue', ''], ['passion', ''], ['coco', ''], ['matcha', ''], ['abricot', '']];
for (const [k, t] of CREMES) {
  const f = FLAVORS[k];
  const top = t === 'nuts' ? nuts('#9B6A3C') : t === 'pist' ? nuts('#7FA84E') : t === 'berry' ? berries(shade(f.color, -0.1)) : k === 'vanille' ? pod : '';
  add(`creme-${k}`, `Crème ${f.label}`, 'Crèmes', [`creme ${f.label}`, `creme de ${f.label}`, `creme au ${f.label}`, `creme a la ${f.label}`, `mousse ${f.label}`, `creme patissiere ${f.label}`, `creme diplomate ${f.label}`, `creme mousseline ${f.label}`], bowlCream(f.color, top));
}
add('creme-patissiere', 'Crème pâtissière', 'Crèmes', ['creme patissiere', 'creme diplomate', 'creme mousseline', 'creme anglaise', 'creme'], bowlCream('#F3DE97', pod));
add('chantilly', 'Chantilly', 'Crèmes', ['chantilly', 'creme fouettee', 'creme montee'], bowlCream('#FFFDF7'));
add('creme-beurre', 'Crème au beurre', 'Crèmes', ['creme au beurre'], bowlCream('#F8EBC2'));

for (const k of ['chocolat', 'lait', 'blanc', 'framboise', 'passion', 'pistache', 'caramel', 'cafe', 'citron', 'noisette']) {
  const f = FLAVORS[k];
  add(`ganache-${k}`, `Ganache ${f.label}`, 'Ganaches, pralinés & pâtes', [`ganache ${f.label}`, `ganache montee ${f.label}`, `glacage ${f.label}`], ganache(f.color));
}
add('ganache', 'Ganache', 'Ganaches, pralinés & pâtes', ['ganache', 'ganache montee', 'glacage', 'glacage miroir', 'sauce chocolat'], ganache('#4A2A1C'));
add('caramel-beurre-sale', 'Caramel beurre salé', 'Ganaches, pralinés & pâtes', ['caramel beurre sale', 'caramel', 'sauce caramel'], ganache('#C9792C'));
add('pate-praline', 'Praliné', 'Ganaches, pralinés & pâtes', ['praline', 'pate de praline', 'praline noisette', 'praline amande'], jar('#A8723F'));
add('pate-pistache', 'Pâte de pistache', 'Ganaches, pralinés & pâtes', ['pate de pistache', 'pate pistache'], jar('#8DB35B'));
add('pate-tartiner', 'Pâte à tartiner', 'Ganaches, pralinés & pâtes', ['pate a tartiner', 'gianduja', 'pate noisette'], jar('#6B3E26'));
add('confiture-fraise', 'Confiture / compotée', 'Ganaches, pralinés & pâtes', ['confiture', 'compotee', 'compote', 'marmelade', 'coulis', 'insert fruits'], jar('#C9304E', '#D8435E'));
add('confiture-abricot', 'Confiture d’abricot', 'Ganaches, pralinés & pâtes', ['confiture abricot', 'nappage', 'abricotage'], jar('#F0A04B', '#E68A2E'));
add('lemon-curd', 'Lemon curd', 'Ganaches, pralinés & pâtes', ['lemon curd', 'creme citron', 'curd'], jar('#F3D94A', '#E8C21F'));
add('pate-amande', 'Pâte d’amande', 'Ganaches, pralinés & pâtes', ['pate d amande', 'massepain', 'frangipane', 'creme d amande'], jar('#F1E3C4'));

for (const k of ['framboise', 'pistache', 'chocolat', 'vanille', 'citron', 'cafe', 'caramel', 'violette', 'rose', 'passion', 'fraise', 'myrtille']) {
  const f = FLAVORS[k];
  add(`macaron-${k}`, `Macaron ${f.label}`, 'Macarons', [`macaron ${f.label}`, `macarons ${f.label}`], macaron(k === 'chocolat' ? '#7A4A32' : k === 'cafe' ? '#A87A55' : f.color));
}
for (const k of ['chocolat', 'cafe', 'vanille', 'caramel', 'framboise', 'pistache', 'citron', 'praline']) {
  const f = FLAVORS[k];
  add(`eclair-${k}`, `Éclair ${f.label}`, 'Éclairs & choux', [`eclair ${f.label}`, `eclair au ${f.label}`, `eclair a la ${f.label}`], eclair(k === 'vanille' ? '#F6EFD8' : f.color));
}
add('eclair', 'Éclair', 'Éclairs & choux', ['eclair', 'eclairs'], eclair('#5A3322'));
add('chou', 'Chou / profiterole', 'Éclairs & choux', ['chou', 'choux', 'profiterole', 'pate a choux', 'craquelin'], puff());
add('chouquette', 'Chouquette', 'Éclairs & choux', ['chouquette', 'chouquettes'], puff(Array.from({ length: 9 }, (_, i) => `<rect x="${16 + (i * 7) % 30}" y="${20 + (i * 5) % 16}" width="3.5" height="3" rx="1" fill="#fff"/>`).join('')));
add('profiterole', 'Profiterole chocolat', 'Éclairs & choux', ['profiterole', 'profiteroles'], puff('', '<path d="M13 30c4-12 34-12 38 0-2 3-3 10-5 4-2 6-4 0-6 4-3-3-6 2-9-1-3 4-5-3-8 1-3-4-6 3-10-8z" fill="#4A2A1C"/>'));
add('religieuse', 'Religieuse', 'Éclairs & choux', ['religieuse'], svg(`
  <ellipse cx="32" cy="58" rx="18" ry="3" fill="#000" opacity=".12"/>
  <path d="M12 50c-2-10 8-16 20-16s22 6 20 16c-2 6-38 6-40 0z" fill="${CRUST}"/>
  <path d="M12 44c2-8 38-8 40 0-4 3-36 3-40 0z" fill="#5A3322"/>
  <path d="M18 34c2-3 26-3 28 0-2 3-26 3-28 0z" fill="#FFFDF7"/>
  <circle cx="32" cy="23" r="11" fill="${CRUST}"/><path d="M22 21c2-8 18-8 20 0-4 2-16 2-20 0z" fill="#5A3322"/>
  <path d="M29 12q3-6 6 0z" fill="#FFFDF7"/><ellipse cx="27" cy="18" rx="3" ry="1.3" fill="#fff" opacity=".4"/>`));
add('paris-brest', 'Paris-brest', 'Éclairs & choux', ['paris brest', 'paris-brest'], svg(`
  <ellipse cx="32" cy="50" rx="26" ry="5" fill="#000" opacity=".12"/>
  <ellipse cx="32" cy="38" rx="26" ry="12" fill="${CRUST}"/>
  <ellipse cx="32" cy="38" rx="11" ry="4.5" fill="#F7F3EA"/>
  <path d="M7 36c2-6 48-6 50 0-4 4-46 4-50 0z" fill="#C79A63"/>
  <path d="M9 33c3-9 43-9 46 0-3-2-43-2-46 0z" fill="${shade(CRUST, 0.1)}"/>
  ${[[14, 30], [22, 27], [32, 26], [42, 27], [50, 30], [18, 33], [46, 33]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.6" fill="#E8D2A6" stroke="#B98552" stroke-width=".6"/>`).join('')}
  <circle cx="26" cy="29" r=".9" fill="#fff"/><circle cx="38" cy="29" r=".9" fill="#fff"/><circle cx="31" cy="31" r=".9" fill="#fff"/>`));

add('tarte-citron', 'Tarte citron meringuée', 'Tartes', ['tarte citron', 'tarte au citron', 'tarte citron meringuee', 'tartelette citron'], tart('#F3D94A', meringue));
add('tarte-fraise', 'Tarte aux fraises', 'Tartes', ['tarte fraise', 'tarte aux fraises', 'tartelette fraise'], tart('#F6E3A6', strawberries));
add('tarte-framboise', 'Tarte aux framboises', 'Tartes', ['tarte framboise', 'tarte aux framboises', 'tartelette framboise'], tart('#F6E3A6', raspberries));
add('tarte-myrtille', 'Tarte aux myrtilles', 'Tartes', ['tarte myrtille', 'tarte aux myrtilles'], tart('#F6E3A6', blueberries));
add('tarte-pommes', 'Tarte aux pommes', 'Tartes', ['tarte pomme', 'tarte aux pommes', 'tarte tatin', 'tatin', 'tarte normande'], tart('#F2D58A', apples));
add('tarte-abricot', 'Tarte abricot', 'Tartes', ['tarte abricot', 'tarte aux abricots'], tart('#F6E3A6', apricots));
add('tarte-poire', 'Tarte poire amandine', 'Tartes', ['tarte poire', 'bourdaloue', 'amandine'], tart('#E8CF9A', pears));
add('tarte-chocolat', 'Tarte au chocolat', 'Tartes', ['tarte chocolat', 'tarte au chocolat', 'tartelette chocolat'], tart('#4A2A1C', chocoTop));
add('tarte-praline', 'Tarte au praliné', 'Tartes', ['tarte praline', 'tarte noisette'], tart('#A8723F', nuts('#7A4E2A').replace(/cx="(\d+)"/g, (_, x) => `cx="${Number(x) - 8}"`).replace(/cy="(\d+)"/g, (_, y) => `cy="${Number(y) + 10}"`)));
add('tarte-flan', 'Flan pâtissier', 'Tartes', ['flan', 'flan patissier', 'flan parisien'], svg(`
  <ellipse cx="32" cy="54" rx="24" ry="3" fill="#000" opacity=".12"/>
  <path d="M8 26h48l-4 26H12z" fill="${CRUST}"/><path d="M11 30h42l-3 18H14z" fill="#F6D86B"/>
  <path d="M8 26h48c0-4-6-6-24-6S8 22 8 26z" fill="#9C5A22"/><ellipse cx="22" cy="23" rx="6" ry="1.3" fill="#fff" opacity=".25"/>`));

add('entremets-chocolat', 'Entremets chocolat', 'Gâteaux & entremets', ['entremets chocolat', 'entremet chocolat', 'trianon', 'royal chocolat', 'gateau chocolat'], entremets('#3E2216', `<path d="M24 22l8-6 8 6" stroke="${GOLD}" stroke-width="1.8" fill="none"/>`));
add('entremets-framboise', 'Entremets framboise', 'Gâteaux & entremets', ['entremets framboise', 'entremet framboise', 'entremets fruits rouges'], entremets('#C9304E', '<circle cx="28" cy="22" r="3" fill="#A51F3A"/><circle cx="35" cy="21" r="3" fill="#A51F3A"/><path d="M38 18l3-3" stroke="#4E8A3A" stroke-width="1.6"/>'));
add('entremets-mangue', 'Entremets exotique', 'Gâteaux & entremets', ['entremets mangue', 'entremets exotique', 'entremets passion'], entremets('#F2A93B', '<circle cx="32" cy="22" r="3.4" fill="#fff"/><circle cx="32" cy="22" r="1.4" fill="#3B2417"/>'));
add('entremets-pistache', 'Entremets pistache', 'Gâteaux & entremets', ['entremets pistache', 'entremet pistache'], entremets('#8DB35B', nuts('#5E8A33').replace(/cy="(\d+)"/g, (_, y) => `cy="${Number(y)}"`)));
add('entremets-vanille', 'Entremets vanille', 'Gâteaux & entremets', ['entremets vanille', 'entremet vanille', 'entremets'], entremets('#F6EFD8', pod.replace('M38 24', 'M30 24')));
add('fraisier', 'Fraisier', 'Gâteaux & entremets', ['fraisier', 'framboisier'], svg(`
  <ellipse cx="32" cy="56" rx="26" ry="3" fill="#000" opacity=".12"/>
  <rect x="6" y="22" width="52" height="32" rx="4" fill="#F7EBD0"/>
  <rect x="6" y="46" width="52" height="8" rx="3" fill="${CRUST}"/><rect x="6" y="22" width="52" height="6" rx="3" fill="#F2A2B8"/>
  ${[11, 21, 31, 41, 51].map((x) => `<path d="M${x - 4} 38c0-7 8-7 8 0s-8 7-8 0z" fill="#E33B47"/><path d="M${x} 33v10" stroke="#F7C1C6" stroke-width="1"/>`).join('')}
  <path d="M28 18c-3-4 1-8 4-6 3-2 7 2 4 6z" fill="#E33B47"/><path d="M30 12l2 2 2-2" stroke="#4E8A3A" stroke-width="1.4" fill="none"/>`));
add('opera', 'Opéra', 'Gâteaux & entremets', ['opera', 'gateau opera'], svg(`
  <ellipse cx="32" cy="54" rx="26" ry="3" fill="#000" opacity=".12"/>
  <rect x="6" y="20" width="52" height="32" rx="3" fill="#3E2216"/>
  ${[27, 33, 39, 45].map((y, i) => `<rect x="6" y="${y}" width="52" height="3" fill="${i % 2 ? '#8B5A3B' : '#B98552'}"/>`).join('')}
  <rect x="6" y="20" width="52" height="5" rx="2" fill="#2A160E"/><rect x="40" y="21" width="9" height="2.5" fill="${GOLD}"/>`));
add('mille-feuille', 'Mille-feuille', 'Gâteaux & entremets', ['mille feuille', 'millefeuille', 'mille-feuille'], svg(`
  <ellipse cx="32" cy="54" rx="26" ry="3" fill="#000" opacity=".12"/>
  ${[[46, CRUST], [40, '#F3DE97'], [34, CRUST], [28, '#F3DE97'], [22, CRUST]].map(([y, f]) => `<rect x="7" y="${y}" width="50" height="6" rx="2" fill="${f}"/>`).join('')}
  <rect x="7" y="16" width="50" height="7" rx="2" fill="#FFFDF7"/>
  ${[12, 20, 28, 36, 44, 52].map((x) => `<path d="M${x} 16l-3 7" stroke="#5A3322" stroke-width="1.2"/>`).join('')}`));
add('cheesecake', 'Cheesecake', 'Gâteaux & entremets', ['cheesecake', 'cheese cake'], svg(`
  <ellipse cx="32" cy="54" rx="24" ry="3" fill="#000" opacity=".12"/>
  <path d="M8 46L56 34v14L8 52z" fill="${CRUST}"/><path d="M8 26l48-6v14L8 46z" fill="#FBF3DF"/><path d="M8 22l48-6v5L8 27z" fill="#C9304E"/>
  <circle cx="20" cy="20" r="3" fill="#A51F3A"/><circle cx="40" cy="17" r="3" fill="#A51F3A"/>`));
add('tiramisu', 'Tiramisu', 'Gâteaux & entremets', ['tiramisu'], svg(`
  <ellipse cx="32" cy="54" rx="26" ry="3" fill="#000" opacity=".12"/>
  ${[[42, '#C79A63'], [34, '#FBF3DF'], [26, '#C79A63']].map(([y, f]) => `<rect x="7" y="${y}" width="50" height="9" rx="2" fill="${f}"/>`).join('')}
  <rect x="7" y="18" width="50" height="9" rx="3" fill="#FBF3DF"/><rect x="7" y="16" width="50" height="4" rx="2" fill="#6B3E26"/>`));
add('buche', 'Bûche de Noël', 'Gâteaux & entremets', ['buche', 'buche de noel'], svg(`
  <ellipse cx="32" cy="52" rx="28" ry="3" fill="#000" opacity=".12"/>
  <rect x="5" y="22" width="48" height="27" rx="12" fill="#5A3322"/>
  ${[12, 22, 32, 42].map((x) => `<path d="M${x} 26c3 6-2 12 2 18" stroke="#3E2216" stroke-width="1.5" fill="none"/>`).join('')}
  <ellipse cx="53" cy="35.5" rx="7" ry="13.5" fill="#F7EBD0"/><path d="M53 26c-4 4 4 6 0 10s4 6 0 9" stroke="#6B3E26" stroke-width="1.6" fill="none"/>
  <path d="M20 22l-4-7 6 3" fill="#4E8A3A"/><circle cx="21" cy="21" r="2" fill="#D8435E"/>`));
add('galette', 'Galette des rois', 'Gâteaux & entremets', ['galette', 'galette des rois', 'pithivier'], svg(`
  <circle cx="33" cy="35" r="28" fill="#000" opacity=".1"/><circle cx="32" cy="32" r="26" fill="#C98A3E"/><circle cx="32" cy="32" r="23" fill="${CRUST}"/>
  ${[-16, -8, 0, 8, 16].map((d) => `<path d="M${16 + d} 12l${20} 40" stroke="#B57532" stroke-width="1.4"/><path d="M${48 + d} 12l-20 40" stroke="#B57532" stroke-width="1.4"/>`).join('')}
  <ellipse cx="25" cy="22" rx="7" ry="3" fill="#fff" opacity=".3"/>`));
add('baba', 'Baba au rhum / savarin', 'Gâteaux & entremets', ['baba', 'baba au rhum', 'savarin'], svg(`
  <ellipse cx="32" cy="56" rx="20" ry="3" fill="#000" opacity=".12"/>
  <path d="M14 54l3-22h30l3 22z" fill="#C98A3E"/><path d="M17 32h30l-1 6H18z" fill="#E7B05E"/>
  <path d="M16 32c0-10 32-10 32 0" fill="#FFFDF7"/><path d="M24 26q8-12 16 0" fill="#FFFDF7"/><circle cx="32" cy="17" r="3.5" fill="#C9304E"/>`));
add('verrine', 'Verrine / mousse', 'Gâteaux & entremets', ['verrine', 'mousse', 'mousse au chocolat', 'trifle', 'parfait'], svg(`
  <ellipse cx="32" cy="58" rx="16" ry="3" fill="#000" opacity=".12"/>
  <path d="M16 10h32l-3 46H19z" fill="#E9EEF1" opacity=".9"/>
  <path d="M18 40h28l-1 15H19z" fill="#C79A63"/><path d="M17.5 30h29l-.6 10H18.2z" fill="#5A3322"/><path d="M17 20h30l-.6 10H17.6z" fill="#FFFDF7"/>
  <circle cx="27" cy="18" r="3" fill="#C9304E"/><circle cx="34" cy="17" r="3" fill="#C9304E"/><rect x="20" y="12" width="3" height="40" rx="1.5" fill="#fff" opacity=".5"/>`));
add('brownie', 'Brownie', 'Gâteaux & entremets', ['brownie', 'fondant', 'moelleux', 'fondant chocolat'], svg(`
  <ellipse cx="32" cy="52" rx="24" ry="3" fill="#000" opacity=".12"/>
  <path d="M10 22l40-4 6 30-40 4z" fill="#4A2A1C"/><path d="M10 22l40-4 2 6-40 4z" fill="#6B3E26"/>
  <path d="M20 32l6 4 5-3M34 40l6-3 4 4" stroke="#2A160E" stroke-width="1.4" fill="none"/>
  <ellipse cx="28" cy="38" rx="3" ry="1.8" fill="#C79A63"/><ellipse cx="42" cy="30" rx="3" ry="1.8" fill="#C79A63"/>`));
add('cake', 'Cake / quatre-quarts', 'Gâteaux & entremets', ['cake', 'quatre quarts', 'cake citron', 'cake marbre', 'pain de genes', 'genoise', 'biscuit'], svg(`
  <ellipse cx="32" cy="52" rx="26" ry="3" fill="#000" opacity=".12"/>
  <rect x="6" y="24" width="52" height="26" rx="5" fill="#E9B86A"/><path d="M6 30c8-12 44-12 52 0v-1c0-6-6-8-26-8S6 22 6 29z" fill="#B57532"/>
  <path d="M30 22c2 3 2 6 0 8" stroke="#8B4F1E" stroke-width="1.8" fill="none"/>`));

add('financier', 'Financier', 'Petits gâteaux & viennoiseries', ['financier', 'financiers', 'visitandine'], svg(`
  <ellipse cx="32" cy="50" rx="26" ry="3" fill="#000" opacity=".12"/>
  <path d="M8 30h48l-3 18H11z" fill="#C98A3E"/><path d="M8 30l3-6h42l3 6z" fill="#E2A957"/><ellipse cx="22" cy="27" rx="6" ry="1.2" fill="#fff" opacity=".3"/>`));
add('madeleine', 'Madeleine', 'Petits gâteaux & viennoiseries', ['madeleine', 'madeleines'], svg(`
  <ellipse cx="32" cy="54" rx="22" ry="3" fill="#000" opacity=".12"/>
  <path d="M32 52C14 52 8 38 10 28c3-12 14-18 22-18s19 6 22 18c2 10-4 24-22 24z" fill="#E2A957"/>
  ${[-14, -7, 0, 7, 14].map((d) => `<path d="M32 50Q${32 + d * 1.2} 30 ${32 + d * 1.6} 14" stroke="#C98A3E" stroke-width="1.6" fill="none"/>`).join('')}`));
add('canele', 'Canelé', 'Petits gâteaux & viennoiseries', ['canele', 'caneles', 'cannele'], svg(`
  <ellipse cx="32" cy="56" rx="18" ry="3" fill="#000" opacity=".12"/>
  <path d="M14 54l3-36h30l3 36z" fill="#6B2E12"/>
  ${[20, 26, 32, 38, 44].map((x) => `<path d="M${x} 20l${(x - 32) * 0.12} 33" stroke="#4A1E0A" stroke-width="2"/>`).join('')}
  <ellipse cx="32" cy="18" rx="15" ry="4" fill="#8B3E18"/><ellipse cx="32" cy="18" rx="6" ry="1.6" fill="#E9B86A"/>`));
add('cookie-maison', 'Cookie', 'Petits gâteaux & viennoiseries', ['cookie', 'cookies'], svg(`
  <circle cx="33" cy="35" r="24" fill="#000" opacity=".1"/><circle cx="32" cy="32" r="23" fill="#E2A957"/>
  ${[[22, 24], [38, 20], [42, 36], [26, 40], [32, 31], [18, 33]].map(([x, y]) => `<rect x="${x}" y="${y}" width="5" height="4" rx="1.5" fill="#4A2A1C"/>`).join('')}`));
add('sable', 'Sablé', 'Petits gâteaux & viennoiseries', ['sable', 'sables', 'shortbread', 'palet breton', 'biscuit sable', 'pate sablee', 'pate sucree'], svg(`
  <circle cx="33" cy="35" r="26" fill="#000" opacity=".1"/>
  ${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<circle cx="${(32 + Math.cos(a) * 21).toFixed(1)}" cy="${(32 + Math.sin(a) * 21).toFixed(1)}" r="5" fill="#EBC27E"/>`; }).join('')}
  <circle cx="32" cy="32" r="22" fill="#EBC27E"/><circle cx="32" cy="32" r="15" fill="none" stroke="#D3A35C" stroke-width="1.4"/>
  <circle cx="26" cy="28" r="1.4" fill="#D3A35C"/><circle cx="38" cy="28" r="1.4" fill="#D3A35C"/><circle cx="32" cy="38" r="1.4" fill="#D3A35C"/>`));
add('meringue', 'Meringue', 'Petits gâteaux & viennoiseries', ['meringue', 'meringues', 'pavlova'], svg(`
  <ellipse cx="32" cy="54" rx="20" ry="3" fill="#000" opacity=".12"/>
  <path d="M12 52c-2-10 6-14 8-20 2-8 6-14 12-22 6 8 10 14 12 22 2 6 10 10 8 20z" fill="#FFFBF2"/>
  <path d="M20 40c4 2 8-2 12 0s8 2 12-1M24 30c3 1 5-1 8 0s5 1 7 0" stroke="#EDE2CC" stroke-width="1.6" fill="none"/><path d="M30 12c1-2 3-2 4 0" stroke="#E7C58A" stroke-width="2" fill="none"/>`));
add('chausson', 'Chausson aux pommes', 'Petits gâteaux & viennoiseries', ['chausson', 'chausson aux pommes', 'turnover'], svg(`
  <ellipse cx="32" cy="52" rx="26" ry="3" fill="#000" opacity=".12"/>
  <path d="M6 48c0-20 14-34 32-34 12 0 20 8 20 18 0 10-8 16-22 16z" fill="#D68E3C"/><path d="M6 48h30c14 0 22-6 22-16" stroke="#B57532" stroke-width="2" fill="none"/>
  <path d="M22 30l6 4M30 24l6 4M38 20l6 4" stroke="#9C5A22" stroke-width="2" stroke-linecap="round"/>`));
add('pain-raisins', 'Pain aux raisins', 'Petits gâteaux & viennoiseries', ['pain aux raisins', 'escargot', 'roule'], svg(`
  <circle cx="33" cy="35" r="25" fill="#000" opacity=".1"/><circle cx="32" cy="32" r="24" fill="#D9A15B"/>
  <path d="M32 32c0-3 4-3 4 0 0 6-10 6-10 0 0-9 15-9 15 0 0 12-20 12-20 0 0-15 26-15 26 0" stroke="#B57532" stroke-width="2.4" fill="none"/>
  ${[[24, 22], [42, 26], [38, 42], [22, 40], [34, 18], [46, 36]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="1.5" fill="#4A2A1C"/>`).join('')}`));
add('brioche-tete', 'Brioche à tête', 'Petits gâteaux & viennoiseries', ['brioche', 'brioche a tete', 'brioche tressee'], svg(`
  <ellipse cx="32" cy="56" rx="20" ry="3" fill="#000" opacity=".12"/>
  <path d="M10 40c0-10 10-14 22-14s22 4 22 14l-6 14H16z" fill="#C98A3E"/>
  ${[16, 24, 32, 40, 48].map((x) => `<path d="M${x} 32l${(x - 32) * 0.15} 20" stroke="#A86A28" stroke-width="1.5"/>`).join('')}
  <circle cx="32" cy="22" r="10" fill="#D9A15B"/><ellipse cx="28" cy="18" rx="3.5" ry="1.8" fill="#fff" opacity=".35"/>`));
add('kouign-amann', 'Kouign-amann', 'Petits gâteaux & viennoiseries', ['kouign amann', 'kouign-amann', 'kouignette'], svg(`
  <circle cx="33" cy="35" r="25" fill="#000" opacity=".1"/>
  <path d="M32 8l8 12 14 2-8 12 4 14-14-4-12 8-2-14-12-8 12-8z" fill="#B5652A"/>
  <path d="M32 14l6 10 10 1-6 9 3 10-10-3-9 6-1-10-9-6 9-6z" fill="#D9883A"/><circle cx="31" cy="30" r="5" fill="#E9A54F"/>`));
add('tropezienne', 'Tropézienne', 'Petits gâteaux & viennoiseries', ['tropezienne', 'tarte tropezienne'], svg(`
  <ellipse cx="32" cy="54" rx="28" ry="3" fill="#000" opacity=".12"/>
  <path d="M6 46c0-4 2-8 26-8s26 4 26 8-6 6-26 6-26-2-26-6z" fill="#D9A15B"/>
  <rect x="7" y="32" width="50" height="8" rx="4" fill="#FFFBF2"/>
  <path d="M6 30c0-10 10-14 26-14s26 4 26 14c0 2-52 2-52 0z" fill="#D9A15B"/>
  ${Array.from({ length: 12 }, (_, i) => `<rect x="${12 + (i * 4)}" y="${19 + (i % 3) * 3}" width="3" height="2.4" rx=".8" fill="#fff"/>`).join('')}`));
add('pate', 'Pâte (feuilletée, brisée…)', 'Petits gâteaux & viennoiseries', ['pate', 'pate feuilletee', 'pate brisee', 'pate levee', 'detrempe', 'pate a pizza', 'pate a brioche'], svg(`
  <ellipse cx="32" cy="54" rx="24" ry="4" fill="#000" opacity=".12"/>
  <path d="M8 46c-2-14 10-24 24-24s26 10 24 24c-2 6-46 6-48 0z" fill="#F4E6C8"/>
  <ellipse cx="24" cy="32" rx="7" ry="3" fill="#fff" opacity=".5"/><path d="M14 46h36" stroke="#E2CFA4" stroke-width="2"/>
  <circle cx="44" cy="20" r="1.3" fill="#fff"/><circle cx="48" cy="24" r="1.1" fill="#fff"/><circle cx="40" cy="16" r="1" fill="#fff"/>`));

add('bonbon-chocolat', 'Bonbon chocolat', 'Chocolaterie & confiserie', ['bonbon chocolat', 'bonbons chocolat', 'praline chocolat', 'chocolat moule'], svg(`
  <ellipse cx="32" cy="52" rx="22" ry="3" fill="#000" opacity=".12"/>
  <rect x="11" y="16" width="42" height="34" rx="6" fill="#3E2216"/><rect x="11" y="16" width="42" height="8" rx="4" fill="#5A3322"/>
  <path d="M18 34c4-6 8 6 12 0s8 6 12 0 6 2 6 2" stroke="${GOLD}" stroke-width="1.8" fill="none"/><ellipse cx="22" cy="20" rx="6" ry="1.5" fill="#fff" opacity=".25"/>`));
add('truffe', 'Truffes', 'Chocolaterie & confiserie', ['truffe', 'truffes', 'truffe chocolat'], svg(`
  <ellipse cx="32" cy="54" rx="24" ry="3" fill="#000" opacity=".12"/>
  ${[[20, 40], [44, 40], [32, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#5A3322"/><circle cx="${x}" cy="${y}" r="12" fill="#7A4A32" opacity=".5"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${x - 6 + (i * 5) % 12}" cy="${y - 5 + (i * 7) % 10}" r=".9" fill="#3E2216"/>`).join('')}`).join('')}`));
add('nougat', 'Nougat', 'Chocolaterie & confiserie', ['nougat', 'nougats', 'nougatine'], svg(`
  <ellipse cx="32" cy="50" rx="26" ry="3" fill="#000" opacity=".12"/>
  <path d="M8 26l44-6 6 24-44 6z" fill="#FBF3E4"/><path d="M8 26l44-6 1 4-44 6z" fill="#F4E9D2"/>
  ${[[18, 34, '#9CC26A'], [30, 30, '#E8D2A6'], [42, 34, '#C9304E'], [24, 42, '#E8D2A6'], [40, 42, '#9CC26A']].map(([x, y, f]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="2" fill="${f}"/>`).join('')}`));
add('guimauve', 'Guimauve', 'Chocolaterie & confiserie', ['guimauve', 'guimauves', 'marshmallow'], svg(`
  <ellipse cx="32" cy="54" rx="24" ry="3" fill="#000" opacity=".12"/>
  <rect x="8" y="30" width="22" height="22" rx="5" fill="#F7B6C8"/><rect x="34" y="30" width="22" height="22" rx="5" fill="#FFF7EE"/><rect x="21" y="10" width="22" height="22" rx="5" fill="#F3DE97"/>`));
add('pate-de-fruits', 'Pâtes de fruits', 'Chocolaterie & confiserie', ['pate de fruits', 'pates de fruits', 'gelee'], svg(`
  <ellipse cx="32" cy="54" rx="24" ry="3" fill="#000" opacity=".12"/>
  ${[[10, 32, '#E33B47'], [34, 32, '#F2A93B'], [22, 12, '#9CC26A']].map(([x, y, f]) => `<rect x="${x}" y="${y}" width="20" height="20" rx="3" fill="${f}"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${Number(x) + 2 + (i * 5) % 16}" y="${Number(y) + 2 + (i * 7) % 16}" width="2" height="2" fill="#fff" opacity=".8"/>`).join('')}`).join('')}`));
add('gousse-vanille', 'Vanille (gousse)', 'Chocolaterie & confiserie', ['gousse de vanille', 'vanille', 'extrait de vanille'], svg(`
  <path d="M12 54C24 40 38 22 54 10" stroke="#2A160E" stroke-width="5" stroke-linecap="round"/><path d="M16 50C28 36 40 22 52 12" stroke="#4A2A1C" stroke-width="1.5"/>
  <path d="M40 40c-6-2-6-10 0-10 0-6 8-6 8 0 6 0 6 8 0 10 0 6-8 6-8 0z" fill="#FFF3C9"/><circle cx="44" cy="35" r="2.2" fill="#F3C94A"/>`));
add('sucre-glace', 'Sucre / sucre glace', 'Chocolaterie & confiserie', ['sucre glace', 'sucre', 'sucre semoule', 'cassonade', 'sucre inverti', 'glucose', 'isomalt'], svg(`
  <ellipse cx="32" cy="56" rx="22" ry="3" fill="#000" opacity=".12"/>
  <path d="M10 54c2-16 10-26 22-26s20 10 22 26z" fill="#FFFFFF"/><path d="M14 54c2-12 8-20 18-20" stroke="#ECE7DE" stroke-width="2" fill="none"/>
  ${Array.from({ length: 10 }, (_, i) => `<circle cx="${14 + i * 4}" cy="${10 + (i * 7) % 14}" r="1.2" fill="#E9E4DA"/>`).join('')}`));

export const PASTRY_ICONS = icons;
export const PASTRY_GROUPS = [...new Set(icons.map((i) => i.group))].map((g) => ({ label: g, items: icons.filter((i) => i.group === g) }));
const byId = new Map(icons.map((i) => [i.id, i]));

export const isPastryIcon = (v: string | null | undefined) => !!v && v.startsWith('rl:');
export const pastryIcon = (v: string) => byId.get(v.slice(3));

const norm = (s: string) => ` ${s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  .split(' ').map((w) => (w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w)).join(' ')} `;

/** Icône pâtisserie suggérée d'après le nom : la plus longue expression trouvée gagne. */
export function suggestPastry(name: string): string | null {
  const n = norm(name);
  let best: { id: string; len: number } | null = null;
  for (const i of icons) for (const k of i.keywords) {
    const kk = norm(k);
    if (n.includes(kk) && (!best || kk.length > best.len)) best = { id: i.id, len: kk.length };
  }
  return best ? `rl:${best.id}` : null;
}
