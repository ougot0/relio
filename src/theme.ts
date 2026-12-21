import { useColorScheme } from 'react-native';

const light = {
  bg: '#F6F6F8', card: '#FFFFFF', text: '#111114', muted: '#6E6E76', border: '#E4E4E9',
  accent: '#2E5BFF', accentText: '#FFFFFF', danger: '#E5484D', success: '#30A46C', warning: '#F5A524', soft: '#EEF2FF',
};
const dark: typeof light = {
  bg: '#0B0B0D', card: '#17171A', text: '#F4F4F6', muted: '#9A9AA3', border: '#2A2A2F',
  accent: '#5B7CFF', accentText: '#FFFFFF', danger: '#FF6369', success: '#3DD68C', warning: '#FFB224', soft: '#1C2140',
};
export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 12, lg: 16 };
