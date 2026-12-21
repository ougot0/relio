import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { space, useColors } from '../../theme';

function Choice({ icon, title, sub, mode }: { icon: 'business-outline' | 'person-outline'; title: string; sub: string; mode: string }) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/auth', params: { mode } })}
      style={({ pressed }) => ({ backgroundColor: c.card, borderRadius: 18, padding: space.lg, borderWidth: 1, borderColor: c.border,
        flexDirection: 'row', alignItems: 'center', gap: space.md, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={24} color={c.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 17, fontWeight: '600', color: c.text }}>{title}</Text>
        <Text style={{ fontSize: 14, color: c.muted, marginTop: 2 }}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={c.muted} />
    </Pressable>
  );
}

export default function Welcome() {
  const c = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg, padding: space.xl, justifyContent: 'space-between' }}>
      <View style={{ marginTop: 80, gap: space.sm }}>
        <Text style={{ fontSize: 44, fontWeight: '800', color: c.text, letterSpacing: -1.5 }}>Relio</Text>
        <Text style={{ fontSize: 18, color: c.muted, lineHeight: 26 }}>
          Communication, savoir-faire et consignes de votre équipe, réunis dans un espace privé.
        </Text>
      </View>
      <View style={{ gap: space.md, marginBottom: space.lg }}>
        <Choice icon="business-outline" title="Je suis une entreprise" sub="Créer l'espace de votre équipe" mode="company" />
        <Choice icon="person-outline" title="Je suis un employé" sub="Rejoindre avec un code d'invitation" mode="employee" />
      </View>
    </SafeAreaView>
  );
}
