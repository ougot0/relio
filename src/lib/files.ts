import { File } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { supabase } from './supabase';

type Bucket = 'company-files' | 'avatars';

function ext(name: string) {
  const m = /\.([a-z0-9]{1,8})$/i.exec(name);
  return m ? m[1].toLowerCase() : 'bin';
}

/** Envoie un fichier local vers un dossier privé (`<companyId|userId>/...`). */
export async function uploadFile(bucket: Bucket, folder: string, uri: string, name: string, mime?: string) {
  // Web : l'URI est un blob: ou data: (sélecteur de fichiers, glisser-déposer, enregistrement vocal).
  const bytes = Platform.OS === 'web' ? await (await fetch(uri)).arrayBuffer() : await new File(uri).arrayBuffer();
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext(name)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType: mime, upsert: false });
  if (error) throw error;
  return path;
}

const cache = new Map<string, { url: string; exp: number }>();

export async function signedUrl(bucket: Bucket, path: string) {
  const k = `${bucket}/${path}`;
  const hit = cache.get(k);
  if (hit && hit.exp > Date.now()) return hit.url;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (error || !data) return null;
  cache.set(k, { url: data.signedUrl, exp: Date.now() + 3_300_000 });
  return data.signedUrl;
}

export function useSignedUrl(bucket: Bucket, path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (!path) return setUrl(null);
    signedUrl(bucket, path).then((u) => alive && setUrl(u));
    return () => { alive = false; };
  }, [bucket, path]);
  return url;
}
