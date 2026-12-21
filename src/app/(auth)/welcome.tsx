import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MAX_WIDTH } from '../../components/ui';
import { display, space, useColors } from '../../theme';

function Choice({ icon, title, sub, mode, primary }: {
  icon: 'business-outline' | 'person-outline'; title: string; sub: string; mode: string; primary?: boolean;
}) {
  const c = useColors();
  const fg = primary ? c.accentText : c.text;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/auth', params: { mode } })}
      style={({ pressed }) => ({
        backgroundColor: primary ? c.accent : c.card, borderRadius: 18, paddingVertical: 18, paddingHorizontal: space.lg,
        borderWidth: primary ? 0 : 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', gap: space.md,
        opacity: pressed ? 0.85 : 1,
      })}>
      <Ionicons name={icon} size={22} color={primary ? c.gold : c.text} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 17, fontWeight: '600', color: fg }}>{title}</Text>
        <Text style={{ fontSize: 14, color: primary ? fg : c.muted, opacity: primary ? 0.7 : 1, marginTop: 2 }}>{sub}</Text>
      </View>
      <Ionicons name="arrow-forward" size={18} color={primary ? c.gold : c.muted} />
    </Pressable>
  );
}

export default function Welcome() {
  const c = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, padding: space.xl, justifyContent: 'space-between', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}>
        <View style={{ marginTop: 56, gap: space.lg }}>
          <Image source={require('../../../assets/logo-mark.png')} style={{ width: 64, height: 63 }} contentFit="contain" />
          <Text style={{ fontFamily: display, fontSize: 52, color: c.text, letterSpacing: -1 }}>Relio</Text>
          <View style={{ width: 36, height: 1.5, backgroundColor: c.gold }} />
          <Text style={{ fontSize: 18, color: c.muted, lineHeight: 27 }}>
            Le savoir-faire, les consignes et la communication de votre équipe, réunis dans un espace privé.
          </Text>
        </View>
        <View style={{ gap: space.md, marginBottom: space.lg }}>
          <Choice primary icon="business-outline" title="Je suis une entreprise" sub="Créer l'espace de votre équipe" mode="company" />
          <Choice icon="person-outline" title="Je suis un employé" sub="Rejoindre avec un code d'invitation" mode="employee" />
        </View>
      </View>
    </SafeAreaView>
  );
}
