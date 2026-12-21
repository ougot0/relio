import type { TaskPriority, TaskStatus } from '../types';

export const PRIORITY: Record<TaskPriority, { label: string; color: string }> = {
  basse: { label: 'Basse', color: '#8E877C' },
  normale: { label: 'Normale', color: '#A8865A' },
  haute: { label: 'Haute', color: '#C27A2C' },
  urgente: { label: 'Urgente', color: '#B4433B' },
};
export const STATUS: Record<TaskStatus, string> = { a_faire: 'À faire', en_cours: 'En cours', terminee: 'Terminée' };
