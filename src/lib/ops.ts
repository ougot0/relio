/** Logique pure du module Opérations (testée dans __tests__/logic.test.ts). */

export type Frequency = 'quotidienne' | 'hebdomadaire' | 'mensuelle';
export const FREQUENCIES: { key: Frequency; label: string }[] = [
  { key: 'quotidienne', label: 'Chaque jour' },
  { key: 'hebdomadaire', label: 'Chaque semaine' },
  { key: 'mensuelle', label: 'Chaque mois' },
];

export type EquipmentKind = 'froid' | 'congelation' | 'chaud';
/** Plages HACCP usuelles proposées par défaut (modifiables). */
export const EQUIPMENT_KINDS: { key: EquipmentKind; label: string; min: number; max: number }[] = [
  { key: 'froid', label: 'Froid positif', min: 0, max: 4 },
  { key: 'congelation', label: 'Congélation', min: -30, max: -18 },
  { key: 'chaud', label: 'Maintien au chaud', min: 63, max: 100 },
];

export interface Equipment { id: string; company_id: string; name: string; kind: EquipmentKind; min_temp: number | null; max_temp: number | null }
export interface TemperatureLog { id: string; equipment_id: string; value: number; ok: boolean; note: string; author_id: string | null; created_at: string }
export interface Checklist { id: string; company_id: string; title: string; frequency: Frequency; items: string[] }
export interface ChecklistCheck { id: string; checklist_id: string; period: string; item: number; user_id: string | null; created_at: string }
export interface Product { id: string; name: string; lot: string; quantity: string; origin: string; made_on: string; dlc: string; status: 'en_cours' | 'consomme' | 'jete'; created_by: string | null; created_at: string }
export interface Shift { id: string; user_id: string; starts_at: string; ends_at: string; label: string }

/** Date locale au format AAAA-MM-JJ. */
export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Début de la période en cours d'une check-list (jour, lundi de la semaine, 1er du mois). */
export function periodStart(freq: Frequency, now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (freq === 'hebdomadaire') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (freq === 'mensuelle') d.setDate(1);
  return isoDate(d);
}

/** État d'un produit selon sa DLC : dépassée, aujourd'hui/demain, ou OK. */
export function dlcState(dlc: string, now = new Date()): 'depassee' | 'bientot' | 'ok' {
  const today = isoDate(now);
  if (dlc < today) return 'depassee';
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return dlc <= isoDate(t) ? 'bientot' : 'ok';
}

/** Multiplie la quantité en tête d'un texte (« 250 g » × 2 → « 500 g », « 1,5 L » × 2 → « 3 L »). */
export function scaleQuantity(q: string, factor: number): string {
  if (factor === 1) return q;
  const m = q.match(/^\s*(\d+(?:[.,]\d+)?)(.*)$/);
  if (!m) return q;
  const v = parseFloat(m[1].replace(',', '.')) * factor;
  const r = Math.round(v * 100) / 100;
  return `${String(r).replace('.', ',')}${m[2]}`;
}

/** Les 14 allergènes à déclaration obligatoire (règlement UE 1169/2011). */
export const ALLERGENS = [
  'Gluten', 'Crustacés', 'Œufs', 'Poissons', 'Arachides', 'Soja', 'Lait', 'Fruits à coque',
  'Céleri', 'Moutarde', 'Sésame', 'Sulfites', 'Lupin', 'Mollusques',
] as const;

/** CSV séparé par des points-virgules (ouvre directement dans Excel en français). */
export function toCsv(rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    const s = String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\n');
}

export function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}
export function fmtDate(iso: string) {
  return new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Lundi de la semaine de `d`, décalé de `weeks` semaines. */
export function monday(d: Date, weeks = 0): Date {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() + weeks * 7);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
