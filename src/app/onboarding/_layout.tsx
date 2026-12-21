import { Stack } from 'expo-router';
import { useColors } from '../../theme';

export default function OnboardingLayout() {
  const c = useColors();
  return <Stack screenOptions={{ headerTitle: '', headerShadowVisible: false, headerStyle: { backgroundColor: c.bg }, headerTintColor: c.accent, contentStyle: { backgroundColor: c.bg }, headerBackButtonDisplayMode: 'minimal' }} />;
}
