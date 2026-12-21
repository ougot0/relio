import type { Membership, Role } from '../types';

/** Miroir de public.default_perm() — la base reste l'autorité (RLS). */
export const PERMISSIONS = {
  library_edit: 'Créer et modifier les fiches',
  library_restore: 'Restaurer et supprimer des fiches',
  tasks_manage: 'Attribuer et gérer toutes les tâches',
  channels_manage: 'Créer des canaux',
  messages_pin: 'Épingler des messages',
  handovers_write: 'Transmettre des consignes',
  ops_manage: 'Configurer contrôles, check-lists et planning',
} as const;
export type Permission = keyof typeof PERMISSIONS;

const DEFAULTS: Record<Role, Permission[]> = {
  dirigeant: Object.keys(PERMISSIONS) as Permission[],
  responsable: ['library_edit', 'library_restore', 'tasks_manage', 'channels_manage', 'messages_pin', 'handovers_write', 'ops_manage'],
  employe: ['library_edit', 'handovers_write'],
};

export const ROLE_LABELS: Record<Role, string> = { dirigeant: 'Dirigeant', responsable: 'Responsable', employe: 'Employé' };

export function defaultPerm(role: Role, perm: Permission) {
  return DEFAULTS[role].includes(perm);
}

export function can(m: Pick<Membership, 'role' | 'permissions'> | null | undefined, perm: Permission) {
  if (!m) return false;
  if (m.role === 'dirigeant') return true;
  const v = m.permissions?.[perm];
  return typeof v === 'boolean' ? v : defaultPerm(m.role, perm);
}
