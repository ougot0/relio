import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { FAMILY_LABELS, TRADES, type TradeFamily } from '../trades';
import { radius, space, useColors } from '../theme';

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Choix multiple des métiers, regroupés par famille, avec recherche. */
export function TradePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const c = useColors();
  const [q, setQ] = useState('');
  const list = TRADES.filter((t) => !q || norm(t.label).includes(norm(q)));
  const families = (Object.keys(FAMILY_LABELS) as TradeFamily[]).filter((f) => list.some((t) => t.family === f));
  return (
    <View style={{ gap: space.sm }}>
      <TextInput value={q} onChangeText={setQ} placeholder="Rechercher un métier (boulanger, coiffeur, électricien…)" placeholderTextColor={c.muted}
        style={{ height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, color: c.text, paddingHorizontal: space.md, fontSize: 16 }} />
      {value.length ? <Text style={{ color: c.muted, fontSize: 13 }}>{value.length} métier(s) choisi(s)</Text> : null}
      {families.map((f) => (
        <View key={f} style={{ gap: space.sm }}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: c.gold, textTransform: 'uppercase', letterSpacing: 1.6, marginTop: space.sm }}>{FAMILY_LABELS[f]}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {list.filter((t) => t.family === f).map((t) => {
              const on = value.includes(t.key);
              return (
                <Pressable key={t.key} onPress={() => onChange(on ? value.filter((k) => k !== t.key) : [...value, t.key])}
                  accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t.label}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 22,
                    backgroundColor: on ? c.accent : c.card, borderWidth: 1, borderColor: on ? c.accent : c.border }}>
                  <Text style={{ fontSize: 18 }}>{t.emoji}</Text>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: on ? c.accentText : c.text }}>{t.label}</Text>
                  {on ? <Ionicons name="checkmark" size={16} color={c.accentText} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      {!list.length ? <Text style={{ color: c.muted }}>Aucun métier trouvé.</Text> : null}
    </View>
  );
}
