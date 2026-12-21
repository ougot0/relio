// Page web affichée après le lien de confirmation d'e-mail (Site URL).
import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { Body, Screen } from '../components/ui';
import { display, space, useColors } from '../theme';

export default function Confirmed() {
  const c = useColors();
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ alignItems: 'center', gap: space.md, marginTop: 80 }}>
        <Image source={require('../../assets/logo-mark.png')} style={{ width: 56, height: 55 }} contentFit="contain" />
        <Text style={{ fontFamily: display, fontSize: 30, color: c.text }}>Adresse confirmée</Text>
        <View style={{ width: 32, height: 1.5, backgroundColor: c.gold }} />
        <Body muted style={{ textAlign: 'center' }}>Revenez dans l'application Relio et connectez-vous avec votre e-mail et votre mot de passe.</Body>
      </View>
    </Screen>
  );
}
