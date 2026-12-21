import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { TRADES } from '../trades';
import { space, useColors } from '../theme';

export function TradePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const c = useColors();
  return (
    <View style={{ gap: space.sm }}>
      {TRADES.map((t) => {
        const on = value.includes(t.key);
        return (
          <Pressable key={t.key} onPress={() => onChange(on ? value.filter((k) => k !== t.key) : [...value, t.key])}
            accessibilityRole="checkbox" accessibilityState={{ checked: on }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: 14,
              backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.accent : c.border }}>
            <Ionicons name={t.icon as 'water-outline'} size={22} color={on ? c.accent : c.muted} />
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: c.text }}>{t.label}</Text>
            <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? c.accent : c.border} />
          </Pressable>
        );
      })}
    </View>
  );
}
