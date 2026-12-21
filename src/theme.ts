import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance, useColorScheme } from 'react-native';

// Identité Relio : sable clair et crème, brun doux, une touche de champagne. Sobre, clair et élégant.
const light = {
  bg: '#F4EFE7', card: '#FBF9F5', text: '#2F2A24', muted: '#8B8276', border: '#E6DED1',
  accent: '#5A4D40', accentText: '#FBF9F5', gold: '#B0916A',
  danger: '#B0524A', success: '#55866A', warning: '#B4883E', soft: '#EEE7DC',
};
const dark: typeof light = {
  bg: '#0D0D0C', card: '#181816', text: '#F3EFE8', muted: '#9C968C', border: '#2A2825',
  accent: '#F3EFE8', accentText: '#141414', gold: '#C9A36A',
  danger: '#E07A70', success: '#7FBF97', warning: '#D9AE5F', soft: '#22201D',
};
export type Colors = typeof light;

/** Apparence choisie par l'utilisateur : automatique (réglage de l'iPhone), clair ou sombre. */
export type ThemePref = 'auto' | 'light' | 'dark';
const KEY = 'relio.theme';
let pref: ThemePref = 'auto';
const listeners = new Set<() => void>();
function apply(p: ThemePref) {
  pref = p;
  try { Appearance.setColorScheme?.(p === 'auto' ? 'unspecified' : p); } catch { /* web : géré par useColors */ }
  listeners.forEach((l) => l());
}
AsyncStorage.getItem(KEY).then((v) => { if (v === 'light' || v === 'dark') apply(v); }).catch(() => {});

export function setThemePref(p: ThemePref) {
  apply(p);
  AsyncStorage.setItem(KEY, p).catch(() => {});
}
export function useThemePref(): ThemePref {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => pref, () => pref);
}

export function useColors(): Colors {
  const system = useColorScheme();
  const p = useThemePref();
  return (p === 'auto' ? system : p) === 'dark' ? dark : light;
}

/** Police d'affichage (titres) : serif élégante intégrée à iOS. */
export const display = 'Georgia';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 10, md: 14, lg: 20 };
