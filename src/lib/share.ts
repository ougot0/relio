import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Platform, Share } from 'react-native';

/** Partage un fichier texte (CSV…) via la feuille de partage iOS : Mail, Fichiers, Drive, WhatsApp… */
export async function shareText(name: string, text: string, mime = 'text/csv') {
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mime }));
    a.download = name; a.click();
    return;
  }
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType: mime, dialogTitle: name, UTI: mime === 'text/csv' ? 'public.comma-separated-values-text' : undefined });
}

/** Partage un texte : feuille de partage iOS ; sur le web, partage natif du navigateur sinon copie dans le presse-papiers. */
export async function shareMessage(message: string) {
  if (Platform.OS !== 'web') return Share.share({ message });
  const nav = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
  if (nav.share) {
    try { return await nav.share({ text: message }); } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  await navigator.clipboard.writeText(message);
  Alert.alert('Texte copié', 'Collez-le dans votre messagerie (Ctrl+V ou ⌘+V).');
}
