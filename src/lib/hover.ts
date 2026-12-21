import type { PressableStateCallbackType } from 'react-native';

/** Survol souris (react-native-web ajoute `hovered` à l'état de Pressable ; toujours false sur iPhone). */
export const isHovered = (s: PressableStateCallbackType) => !!(s as PressableStateCallbackType & { hovered?: boolean }).hovered;
