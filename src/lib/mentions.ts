/** Mentions sans « @ » : on tape le début d'un prénom, Relio propose les membres de l'équipe. */
export interface Person { id: string; first: string; last: string }

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const fullName = (p: Person) => `${p.first} ${p.last}`.trim();

/** Mot en cours de frappe (à la fin du texte). */
export function currentWord(text: string): string {
  const m = /([\p{L}'-]+)$/u.exec(text);
  return m ? m[1] : '';
}

/** Membres dont le prénom ou le nom commence par le mot en cours (au moins 1 lettre). */
export function suggestPeople(text: string, people: Person[], max = 4): Person[] {
  const w = norm(currentWord(text));
  if (!w) return [];
  return people.filter((p) => p.first && (norm(p.first).startsWith(w) || (p.last && norm(p.last).startsWith(w))))
    .filter((p) => norm(p.first) !== w && norm(fullName(p)) !== w)
    .slice(0, max);
}

/** Remplace le mot en cours par le prénom choisi. */
export function applyPerson(text: string, p: Person): string {
  const w = currentWord(text);
  return `${text.slice(0, text.length - w.length)}${p.first} `;
}

/** Membres cités dans le texte (prénom ou prénom + nom, mot entier). */
export function detectPeople(text: string, people: Person[]): string[] {
  const words = new Set(norm(text).split(/[^\p{L}'-]+/u).filter(Boolean));
  return people.filter((p) => p.first && words.has(norm(p.first))).map((p) => p.id);
}
