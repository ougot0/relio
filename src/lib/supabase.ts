import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const isConfigured = Boolean(url && key);

export const supabase = createClient(url ?? 'http://localhost:54321', key ?? 'missing', {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

AppState.addEventListener('change', (s) => {
  if (s === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

/** Traduit les erreurs courantes en français. */
export function errorMessage(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (/Invalid login credentials/i.test(msg)) return 'E-mail ou mot de passe incorrect.';
  if (/already registered/i.test(msg)) return 'Un compte existe déjà avec cet e-mail.';
  if (/Password should be/i.test(msg)) return 'Le mot de passe doit contenir au moins 6 caractères.';
  if (/Email not confirmed/i.test(msg)) return 'Confirmez votre e-mail avant de vous connecter.';
  if (/row-level security|permission denied/i.test(msg)) return "Vous n'avez pas l'autorisation pour cette action.";
  if (/network|fetch/i.test(msg)) return 'Connexion impossible. Vérifiez votre réseau.';
  return msg;
}
