import { Stack, router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '../components/ui';
import { display, useColors } from '../theme';

export default function NotFound() {
  const c = useColors();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: 'Page introuvable', headerShown: false }} />
      <Text style={{ fontFamily: display, fontSize: 64, color: c.gold }}>404</Text>
      <Text style={{ fontFamily: display, fontSize: 26, color: c.text, textAlign: 'center' }}>Cette page n'existe pas</Text>
      <Text style={{ fontSize: 15, color: c.muted, textAlign: 'center', maxWidth: 380 }}>
        Le lien est peut-être incomplet, ou la page a été déplacée.
      </Text>
      <View style={{ width: 260 }}><Button title="Retour à l'accueil" onPress={() => router.replace('/')} /></View>
    </View>
  );
}
