import { Stack } from 'expo-router';
import { useColors } from '../../theme';

export default function AuthLayout() {
  const c = useColors();
  return <Stack screenOptions={{ headerTransparent: true, headerTitle: '', headerTintColor: c.accent, contentStyle: { backgroundColor: c.bg }, headerBackButtonDisplayMode: 'minimal' }} />;
}
