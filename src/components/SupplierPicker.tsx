import { Pressable, Text, View } from 'react-native';
import { suppliersFor } from '../lib/supplierCatalog';
import { useColors } from '../theme';
import { SupplierLogo } from './SupplierLogo';

/** Choix rapide de fournisseurs de l'annuaire, selon les métiers (création du compte). */
export function SupplierPicker({ trades, value, onChange, max = 18 }: { trades: string[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const c = useColors();
  const list = suppliersFor(trades).slice(0, max);
  const toggle = (k: string) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {list.map((s) => {
        const on = value.includes(s.key);
        return (
          <Pressable key={s.key} onPress={() => toggle(s.key)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 6, paddingRight: 12, borderRadius: 999,
              borderWidth: 1, borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accent + '1A' : c.card }}>
            <SupplierLogo name={s.name} site={s.domain} size={26} />
            <Text style={{ color: c.text, fontWeight: on ? '600' : '400' }}>{s.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
