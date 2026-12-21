import { useColorScheme } from 'react-native';

// Identité Relio : noir d'encre et ivoire, une touche de champagne. Sobre et raffiné.
const light = {
  bg: '#F7F5F0', card: '#FFFFFF', text: '#141414', muted: '#7A756C', border: '#E6E1D8',
  accent: '#141414', accentText: '#F7F5F0', gold: '#A8865A',
  danger: '#B4433B', success: '#3F7D5A', warning: '#B7862F', soft: '#F0ECE4',
};
const dark: typeof light = {
  bg: '#0D0D0C', card: '#181816', text: '#F3EFE8', muted: '#9C968C', border: '#2A2825',
  accent: '#F3EFE8', accentText: '#141414', gold: '#C9A36A',
  danger: '#E07A70', success: '#7FBF97', warning: '#D9AE5F', soft: '#22201D',
};
export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Police d'affichage (titres) : serif élégante intégrée à iOS. */
export const display = 'Georgia';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 12, lg: 16 };
