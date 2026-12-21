import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { pickImage, type Picked } from '../lib/pickers';
import { useColors } from '../theme';

export function ImageField({ label, value, onChange, round }: { label: string; value: string | null; onChange: (p: Picked) => void; round?: boolean }) {
  const c = useColors();
  const r = round ? 48 : 20;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={async () => { const p = await pickImage(); if (p) onChange(p); }}
      style={{ alignSelf: 'center', alignItems: 'center', gap: 8 }}>
      {value ? <Image source={{ uri: value }} style={{ width: 96, height: 96, borderRadius: r }} /> : (
        <View style={{ width: 96, height: 96, borderRadius: r, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="camera-outline" size={28} color={c.muted} />
        </View>
      )}
      <Text style={{ color: c.accent, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
}
