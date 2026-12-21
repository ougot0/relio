import { Ionicons } from '@expo/vector-icons';
import { Pressable, TextInput, View } from 'react-native';
import { useColors } from '../theme';
import { Button } from './ui';

/** Éditeur générique de liste de lignes à colonnes (étapes, quantités, check-list…). */
export function ListEditor<T>({ items, onChange, columns, empty, addLabel }: {
  items: T[]; onChange: (v: T[]) => void; empty: T; addLabel: string;
  columns: { key: keyof T; placeholder: string; flex?: number; multiline?: boolean; numeric?: boolean }[];
}) {
  const c = useColors();
  const set = (i: number, k: keyof T, v: string) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  return (
    <View style={{ gap: 8 }}>
      {items.map((it, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          {columns.map((col) => (
            <TextInput key={String(col.key)} value={String(it[col.key] ?? '')} placeholder={col.placeholder} placeholderTextColor={c.muted}
              onChangeText={(v) => set(i, col.key, v)} multiline={col.multiline} keyboardType={col.numeric ? 'decimal-pad' : 'default'}
              style={{ flex: col.flex ?? 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, color: c.text, paddingHorizontal: 10, paddingVertical: 10, fontSize: 15 }} />
          ))}
          <Pressable onPress={() => onChange(items.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel="Supprimer la ligne">
            <Ionicons name="remove-circle-outline" size={22} color={c.danger} />
          </Pressable>
        </View>
      ))}
      <Button variant="ghost" icon="add" title={addLabel} onPress={() => onChange([...items, { ...empty }])} />
    </View>
  );
}
