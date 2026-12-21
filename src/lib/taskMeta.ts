import type { TaskPriority, TaskStatus } from '../types';

export const PRIORITY: Record<TaskPriority, { label: string; color: string }> = {
  basse: { label: 'Basse', color: '#8E8E93' },
  normale: { label: 'Normale', color: '#2E5BFF' },
  haute: { label: 'Haute', color: '#F5A524' },
  urgente: { label: 'Urgente', color: '#E5484D' },
};
export const STATUS: Record<TaskStatus, string> = { a_faire: 'À faire', en_cours: 'En cours', terminee: 'Terminée' };
