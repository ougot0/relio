// Stock & commandes, pointage, congés : types et calculs.

export const UNITS = ['kg', 'g', 'L', 'cl', 'ml', 'pièce', 'carton', 'bouteille', 'sachet', 'boîte'] as const;
export type Unit = (typeof UNITS)[number];
export type MoveKind = 'entree' | 'sortie' | 'perte' | 'inventaire';
export const MOVE_LABELS: Record<MoveKind, string> = { entree: 'Entrée', sortie: 'Sortie', perte: 'Perte', inventaire: 'Inventaire' };

export interface Supplier { id: string; company_id: string; name: string; contact: string; phone: string; email: string; notes: string; website: string; catalog_key: string | null }
export interface StockItem {
  id: string; company_id: string; name: string; category: string; unit: Unit; quantity: number;
  min_quantity: number; par_quantity: number | null; price: number | null; supplier_id: string | null;
  location: string; barcode: string; emoji: string; updated_at: string;
}
export interface StockMovement {
  id: string; item_id: string; kind: MoveKind; quantity: number; before: number; after: number;
  note: string; user_id: string | null; created_at: string;
}
export interface OrderLine { item_id: string; name: string; qty: number; unit: string; price: number | null }
export interface PurchaseOrder {
  id: string; company_id: string; supplier_id: string | null; status: 'envoyee' | 'recue' | 'annulee';
  lines: OrderLine[]; note: string; created_by: string | null; created_at: string; received_at: string | null;
}
export interface TimeEntry { id: string; user_id: string; clock_in: string; clock_out: string | null; note: string }
export type LeaveKind = 'conges' | 'maladie' | 'absence' | 'autre';
export const LEAVE_LABELS: Record<LeaveKind, string> = { conges: 'Congés', maladie: 'Maladie', absence: 'Absence', autre: 'Autre' };
export interface LeaveRequest {
  id: string; user_id: string; kind: LeaveKind; starts_on: string; ends_on: string; reason: string;
  status: 'en_attente' | 'acceptee' | 'refusee'; decided_by: string | null; created_at: string;
}

/** Lit un nombre saisi (virgule acceptée). */
export type OvertimeStatus = 'a_valider' | 'validee' | 'refusee';
export const OVERTIME_LABELS: Record<OvertimeStatus, string> = { a_valider: 'À valider', validee: 'Validée', refusee: 'Refusée' };
export interface OvertimeEntry { id: string; user_id: string; work_date: string; hours: number; note: string; status: OvertimeStatus; created_at: string }

/** Premier jour du mois (décalé de `offset` mois) au format AAAA-MM-JJ. */
export function monthStart(d: Date, offset = 0): string {
  const m = new Date(d.getFullYear(), d.getMonth() + offset, 1);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-01`;
}

/** Total d'heures sup par employé (les refusées ne comptent pas), trié du plus grand au plus petit. */
export function overtimeTotals(entries: Pick<OvertimeEntry, 'user_id' | 'hours' | 'status'>[]): { user_id: string; hours: number; count: number }[] {
  const m = new Map<string, { user_id: string; hours: number; count: number }>();
  for (const e of entries) {
    if (e.status === 'refusee') continue;
    const t = m.get(e.user_id) ?? { user_id: e.user_id, hours: 0, count: 0 };
    t.hours += Number(e.hours); t.count += 1; m.set(e.user_id, t);
  }
  return [...m.values()].sort((a, b) => b.hours - a.hours);
}

export function parseNum(s: string): number | null {
  const n = Number(s.replace(/\s/g, '').replace(',', '.'));
  return s.trim() && Number.isFinite(n) ? n : null;
}

/** 1,5 · 12 · 0,25 */
export function fmtNum(n: number): string {
  return (Math.round(n * 1000) / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

export function fmtEuro(n: number): string {
  return n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
}

export function isLow(i: Pick<StockItem, 'quantity' | 'min_quantity'>): boolean {
  return i.min_quantity > 0 && i.quantity <= i.min_quantity;
}

/** Quantité à recommander : jusqu'au stock idéal, sinon de quoi revenir au double du seuil quand on est sous le seuil. */
export function toOrder(i: Pick<StockItem, 'quantity' | 'min_quantity' | 'par_quantity'>): number {
  if (i.par_quantity != null && i.par_quantity > 0) return Math.max(i.par_quantity - i.quantity, 0);
  if (isLow(i)) return Math.max(i.min_quantity * 2 - i.quantity, 0);
  return 0;
}

export function stockValue(items: Pick<StockItem, 'quantity' | 'price'>[]): number {
  return items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);
}

const MASS: Record<string, number> = { kg: 1000, g: 1 };
const VOL: Record<string, number> = { l: 1000, cl: 10, ml: 1 };
const PIECE = ['pièce', 'pièces', 'piece', 'pieces', 'pc', 'pcs', 'u', ''];

/** Convertit une quantité d'une unité vers une autre (masse, volume, pièce). null si incompatible. */
export function convert(qty: number, from: string, to: string): number | null {
  const f = from.trim().toLowerCase(), t = to.trim().toLowerCase();
  if (f === t) return qty;
  if (MASS[f] && MASS[t]) return (qty * MASS[f]) / MASS[t];
  if (VOL[f] && VOL[t]) return (qty * VOL[f]) / VOL[t];
  if (PIECE.includes(f) && PIECE.includes(t)) return qty;
  return null;
}

/** Coût d'un ingrédient de recette d'après le prix unitaire de l'article en stock. */
export function ingredientCost(qty: string, unit: string, item: Pick<StockItem, 'price' | 'unit'> | undefined): number | null {
  if (!item || item.price == null) return null;
  const q = parseNum(qty);
  if (q == null) return null;
  const inStockUnit = convert(q, unit, item.unit);
  return inStockUnit == null ? null : inStockUnit * item.price;
}

/** Durée en heures entre deux dates (fin = maintenant si absente). */
export function hoursBetween(a: string, b: string | null, now = new Date()): number {
  return Math.max(((b ? new Date(b) : now).getTime() - new Date(a).getTime()) / 36e5, 0);
}

export function fmtHours(h: number): string {
  const m = Math.round(h * 60);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

/** Texte du bon de commande à envoyer au fournisseur. */
export function orderText(company: string, supplier: string, lines: OrderLine[]): string {
  return [
    `Bonjour${supplier ? ` ${supplier}` : ''},`, '',
    `Voici la commande de ${company} :`,
    ...lines.map((l) => `• ${l.name} : ${fmtNum(l.qty)} ${l.unit}`), '',
    'Merci de confirmer la livraison.', '', company,
  ].join('\n');
}

const key = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Article de stock correspondant à un ingrédient (nom identique, sinon nom contenu). */
export function matchStock<T extends Pick<StockItem, 'name'>>(ingredient: string, items: T[]): T | undefined {
  const k = key(ingredient);
  if (!k) return undefined;
  return items.find((i) => key(i.name) === k)
    ?? items.filter((i) => key(i.name).length >= 3 && ` ${k} `.includes(` ${key(i.name)} `)).sort((a, b) => b.name.length - a.name.length)[0];
}
