import { isoDate } from './ops';

export type OrderStatus = 'a_preparer' | 'prete' | 'livree' | 'annulee';
export const ORDER_STATUS: Record<OrderStatus, string> = { a_preparer: 'À préparer', prete: 'Prête', livree: 'Livrée', annulee: 'Annulée' };
export interface OrderLineC { label: string; qty: number; price: number | null }
export interface CustomerOrder {
  id: string; company_id: string; client_name: string; client_phone: string; address: string; due_at: string;
  lines: OrderLineC[]; total: number | null; deposit: number | null; note: string; status: OrderStatus;
  assigned_to: string | null; signature: string | null; signed_by: string; signed_at: string | null;
  created_by: string | null; created_at: string;
}

/** Total des lignes ayant un prix (null si aucune ligne n'a de prix). */
export function linesTotal(lines: OrderLineC[]): number | null {
  const priced = lines.filter((l) => l.price != null);
  if (!priced.length) return null;
  return Math.round(priced.reduce((s, l) => s + l.qty * (l.price as number), 0) * 100) / 100;
}

/** Reste à payer après acompte. */
export function remaining(total: number | null, deposit: number | null): number | null {
  if (total == null) return null;
  return Math.max(Math.round((total - (deposit ?? 0)) * 100) / 100, 0);
}

/** Libellé du jour : « En retard », « Aujourd'hui », « Demain » ou la date. */
export function dayLabel(dueAt: string, now = new Date()): string {
  const d = isoDate(new Date(dueAt));
  const today = isoDate(now);
  const t = new Date(now); t.setDate(t.getDate() + 1);
  if (d < today) return 'En retard';
  if (d === today) return "Aujourd'hui";
  if (d === isoDate(t)) return 'Demain';
  return new Date(dueAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** SMS « commande prête » à envoyer au client. */
export function readySms(company: string, o: Pick<CustomerOrder, 'client_name' | 'total' | 'deposit'>): string {
  const rest = remaining(o.total, o.deposit);
  return `Bonjour ${o.client_name}, votre commande chez ${company} est prête.${rest ? ` Reste à régler : ${rest.toFixed(2).replace('.', ',')} €.` : ''} À bientôt !`;
}

export function statusColor(c: { success: string; muted: string; danger: string; warning: string }, s: OrderStatus): string {
  return s === 'prete' ? c.success : s === 'livree' ? c.muted : s === 'annulee' ? c.danger : c.warning;
}
