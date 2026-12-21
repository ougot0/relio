import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { display, space, useColors } from '../theme';
import { Body, Label, Screen } from './ui';

export type Section = { title: string; body: string };

/** Page publique simple (confidentialité, assistance), servie aussi sur le web. */
export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  const c = useColors();
  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <View style={{ alignItems: 'center', gap: space.md, marginTop: 32, marginBottom: 8 }}>
        <Image source={require('../../assets/logo-mark.png')} style={{ width: 48, height: 47 }} contentFit="contain" />
        <Text style={{ fontFamily: display, fontSize: 30, color: c.text, textAlign: 'center' }}>{title}</Text>
        <View style={{ width: 32, height: 1.5, backgroundColor: c.gold }} />
        <Body muted style={{ textAlign: 'center' }}>{intro}</Body>
      </View>
      {sections.map((s) => (
        <View key={s.title} style={{ gap: 6 }}>
          <Label>{s.title}</Label>
          <Body>{s.body}</Body>
        </View>
      ))}
    </Screen>
  );
}
