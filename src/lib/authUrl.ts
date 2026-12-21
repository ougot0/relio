// Lecture d'une URL de retour OAuth (Google / Apple), sans dépendance native.

/** Extrait les jetons (fragment #) ou le code PKCE (?code=) d'une URL de retour. */
export function parseAuthUrl(url: string): { access_token?: string; refresh_token?: string; code?: string; error?: string } {
  const hashAt = url.indexOf('#');
  const beforeHash = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const query = beforeHash.includes('?') ? beforeHash.slice(beforeHash.indexOf('?') + 1) : '';
  const hash = hashAt >= 0 ? url.slice(hashAt + 1) : '';
  const out: Record<string, string> = {};
  for (const part of [query, hash]) new URLSearchParams(part).forEach((v, k) => { out[k] = v; });
  return { access_token: out.access_token, refresh_token: out.refresh_token, code: out.code, error: out.error_description || out.error };
}
