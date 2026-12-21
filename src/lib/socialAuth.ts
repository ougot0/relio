import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { parseAuthUrl } from './authUrl';
import { supabase } from './supabase';

export { parseAuthUrl };

export type SocialProvider = 'apple' | 'google';

/** Ouvre une session à partir d'une URL de retour OAuth. Renvoie true si connecté. */
export async function sessionFromUrl(url: string) {
  const p = parseAuthUrl(url);
  if (p.error) throw new Error(p.error);
  if (p.access_token && p.refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
    if (error) throw error;
    return true;
  }
  if (p.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(p.code);
    if (error) throw error;
    return true;
  }
  return false;
}

/** Sign in with Apple natif (iPhone / iPad / Mac). */
async function appleNative() {
  const raw = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
  const cred = await AppleAuthentication.signInAsync({
    requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    nonce: hashed,
  });
  if (!cred.identityToken) throw new Error('Apple n\'a pas renvoyé d\'identifiant.');
  const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken, nonce: raw });
  if (error) throw error;
  // Apple ne donne le nom qu'à la toute première connexion : on le garde s'il manque au profil.
  const first = cred.fullName?.givenName?.trim(); const last = cred.fullName?.familyName?.trim();
  if (data.user && (first || last)) {
    await supabase.from('profiles').update({ ...(first ? { first_name: first } : {}), ...(last ? { last_name: last } : {}) })
      .eq('id', data.user.id).eq('first_name', '');
  }
}

/** Connexion par le navigateur (Google partout, Apple sur le web). */
async function oauth(provider: SocialProvider) {
  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/auth-callback` } });
    if (error) throw error;
    return; // la page part chez le fournisseur puis revient sur /auth-callback
  }
  const redirectTo = Linking.createURL('auth-callback');
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } });
  if (error) throw error;
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type === 'success') await sessionFromUrl(res.url);
}

export async function appleAvailable() {
  // Sur le web, Apple demande un « Services ID » en plus : affiché seulement une fois configuré.
  if (Platform.OS === 'web') return process.env.EXPO_PUBLIC_APPLE_WEB === '1';
  return Platform.OS === 'ios' && (await AppleAuthentication.isAvailableAsync());
}

/** Lance la connexion. Renvoie false si l'utilisateur a annulé. */
export async function signInWith(provider: SocialProvider): Promise<boolean> {
  try {
    if (provider === 'apple' && Platform.OS === 'ios') await appleNative();
    else await oauth(provider);
    return true;
  } catch (e) {
    if ((e as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return false;
    throw e;
  }
}
