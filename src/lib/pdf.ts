import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { Company, LibraryItem } from '../types';
import { signedUrl } from './files';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Image privée -> data URL (le PDF est généré hors ligne, sans URL signée). */
async function dataUrl(bucket: 'company-files', path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  try {
    const url = await signedUrl(bucket, path);
    if (!url) return null;
    const blob = await (await fetch(url)).blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function itemHtml(item: LibraryItem, company: Company, categoryLabel: string, logo: string | null, photos: string[]) {
  const c = item.content ?? {};
  const fields = Object.entries(c.fields ?? {}).filter(([, v]) => v);
  const date = new Date(item.updated_at).toLocaleDateString('fr-FR', { dateStyle: 'long' });
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>
  @page { margin: 22mm 18mm; }
  body { font-family: -apple-system, Helvetica, sans-serif; color: #141414; font-size: 11pt; line-height: 1.5; }
  header { display: flex; align-items: center; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid #A8865A; margin-bottom: 26px; }
  header img { width: 40px; height: 40px; object-fit: cover; border-radius: 8px; }
  header .co { font-size: 10pt; letter-spacing: 2.5px; text-transform: uppercase; font-weight: 600; }
  header .cat { margin-left: auto; font-size: 9pt; color: #7A756C; letter-spacing: 1px; text-transform: uppercase; }
  h1 { font-family: Georgia, serif; font-weight: normal; font-size: 26pt; margin: 0 0 4px; }
  .meta { color: #7A756C; font-size: 9pt; margin-bottom: 18px; }
  h2 { font-size: 9pt; letter-spacing: 2px; text-transform: uppercase; color: #A8865A; margin: 22px 0 8px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 6px 0; border-bottom: 1px solid #E6E1D8; vertical-align: top; }
  td.q { text-align: right; white-space: nowrap; padding-left: 12px; font-variant-numeric: tabular-nums; }
  td.k { color: #7A756C; width: 38%; }
  ol { padding-left: 20px; } ol li { margin-bottom: 8px; }
  ul.check { list-style: none; padding: 0; } ul.check li::before { content: '☐  '; }
  .photos { display: flex; flex-wrap: wrap; gap: 8px; } .photos img { width: 48%; border-radius: 6px; }
  footer { margin-top: 30px; font-size: 8pt; color: #9C968C; text-align: center; }
  </style></head><body>
  <header>${logo ? `<img src="${logo}"/>` : ''}<span class="co">${esc(company.name)}</span><span class="cat">${esc(categoryLabel)}</span></header>
  <h1>${esc(item.title)}</h1>
  <div class="meta">Version ${item.version} · mise à jour le ${esc(date)}</div>
  ${c.text ? `<p>${esc(c.text).replace(/\n/g, '<br/>')}</p>` : ''}
  ${fields.length ? `<h2>Informations</h2><table>${fields.map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>` : ''}
  ${c.allergens?.length ? `<h2>Allergènes</h2><p>${c.allergens.map(esc).join(', ')}</p>` : ''}
  ${c.ingredients?.length ? `<h2>Ingrédients</h2><table>${c.ingredients.map((i) => `<tr><td>${esc(i.name)}</td><td class="q">${esc(i.qty)} ${esc(i.unit)}</td></tr>`).join('')}</table>` : ''}
  ${c.steps?.length ? `<h2>Étapes</h2><ol>${c.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
  ${c.checklist?.length ? `<h2>Check-list</h2><ul class="check">${c.checklist.map((x) => `<li>${esc(x.label)}</li>`).join('')}</ul>` : ''}
  ${photos.length ? `<h2>Photos</h2><div class="photos">${photos.map((p) => `<img src="${p}"/>`).join('')}</div>` : ''}
  <footer>${esc(company.name)} · document interne</footer>
  </body></html>`;
}

/** Génère le PDF d'une fiche et ouvre la feuille de partage iOS (enregistrer, imprimer, envoyer). */
export async function shareItemPdf(item: LibraryItem, company: Company, categoryLabel: string) {
  const [logo, ...photos] = await Promise.all([
    dataUrl('company-files', company.logo_path),
    ...(item.content?.photos ?? []).slice(0, 6).map((p) => dataUrl('company-files', p)),
  ]);
  const html = itemHtml(item, company, categoryLabel, logo, photos.filter((p): p is string => !!p));
  if (Platform.OS === 'web') return printHtmlWeb(html, item.title);
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: item.title });
}

/** Web : imprime la page dans un cadre invisible (le navigateur propose « Enregistrer en PDF »). */
export function printHtmlWeb(html: string, title: string) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  frame.srcdoc = html.replace('<head>', `<head><title>${esc(title)}</title>`);
  frame.onload = () => {
    const w = frame.contentWindow!;
    const images = Array.from(w.document.images);
    Promise.all(images.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))).then(() => {
      w.focus(); w.print();
      setTimeout(() => frame.remove(), 60_000);
    });
  };
  document.body.appendChild(frame);
}
