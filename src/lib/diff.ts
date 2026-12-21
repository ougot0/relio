import type { LibraryContent } from '../types';

export interface Change { field: string; before: string; after: string }

const LABELS: Record<string, string> = {
  title: 'Titre', text: 'Description', fields: 'Informations', ingredients: 'Quantités',
  steps: 'Étapes', checklist: 'Check-list', photos: 'Photos', attachments: 'Documents',
};

function show(key: string, v: unknown): string {
  if (v == null) return '—';
  if (key === 'ingredients' && Array.isArray(v)) return v.map((i) => `${i.qty} ${i.unit} ${i.name}`.trim()).join('\n');
  if (key === 'steps' && Array.isArray(v)) return v.map((s, i) => `${i + 1}. ${s}`).join('\n');
  if (key === 'checklist' && Array.isArray(v)) return v.map((c) => `☐ ${c.label}`).join('\n');
  if ((key === 'photos' || key === 'attachments') && Array.isArray(v)) return `${v.length} élément(s)`;
  if (key === 'fields' && typeof v === 'object') return Object.entries(v as object).map(([k, x]) => `${k} : ${x}`).join('\n');
  return String(v);
}

/** Différences lisibles entre deux versions d'une fiche. */
export function diffVersions(
  a: { title: string; content: LibraryContent } | null,
  b: { title: string; content: LibraryContent },
): Change[] {
  const before: Record<string, unknown> = { title: a?.title, ...(a?.content ?? {}) };
  const after: Record<string, unknown> = { title: b.title, ...b.content };
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => k in LABELS);
  return keys
    .filter((k) => JSON.stringify(before[k] ?? null) !== JSON.stringify(after[k] ?? null))
    .map((k) => ({ field: LABELS[k], before: show(k, before[k]), after: show(k, after[k]) }));
}
