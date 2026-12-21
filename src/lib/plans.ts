/**
 * Forfaits SaaS payés par l'entreprise. Les paiements ne sont PAS implémentés :
 * l'activation se fera côté serveur (webhook App Store / RevenueCat → service_role),
 * jamais depuis l'application. Voir README « Abonnements ».
 */
export interface Plan { id: string; name: string; maxMembers: number; monthly: number; yearly: number; iosProductId: string }

export const TRIAL_DAYS = 14;
export const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', maxMembers: 10, monthly: 29, yearly: 290, iosProductId: 'relio.starter' },
  { id: 'pro', name: 'Pro', maxMembers: 30, monthly: 69, yearly: 690, iosProductId: 'relio.pro' },
  { id: 'business', name: 'Business', maxMembers: 100, monthly: 149, yearly: 1490, iosProductId: 'relio.business' },
];

export const STATUS_LABELS: Record<string, string> = {
  trialing: "Période d'essai", active: 'Actif', past_due: 'Paiement en retard', canceled: 'Résilié', expired: 'Expiré',
};

export function trialDaysLeft(trialEndsAt: string, now = new Date()) {
  return Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - now.getTime()) / 86_400_000));
}
