import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { ProductEmoji } from '../../components/EmojiPicker';
import { Body, Button, Card, Empty, Input, Screen } from '../../components/ui';
import { fmtNum, parseNum, type StockItem } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

/** Inventaire : saisir les quantités comptées, seules les différences sont enregistrées. */
export default function Inventory() {
  const { company } = useCompany();
  const c = useColors();
  const [counted, setCounted] = useState<Record<string, string>>({});
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const { data } = useLive(async () => {
    const { data } = await supabase.from('stock_items').select('*').eq('company_id', company!.id).order('category').order('name');
    return (data ?? []) as StockItem[];
  }, ['stock_items'], company?.id);

  const changes = (data ?? []).filter((i) => { const v = parseNum(counted[i.id] ?? ''); return v != null && v !== i.quantity; });

  async function validate() {
    setBusy(true);
    const { error } = await supabase.from('stock_movements').insert(changes.map((i) => ({
      company_id: company!.id, item_id: i.id, kind: 'inventaire', quantity: parseNum(counted[i.id])!, note: 'Inventaire',
    })));
    setBusy(false);
    if (error) return Alert.alert('Erreur', errorMessage(error));
    Alert.alert('Inventaire enregistré', `${changes.length} produit(s) mis à jour.`);
    router.back();
  }

  const list = (data ?? []).filter((i) => !q || i.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Inventaire' }} />
      <Body muted>Comptez chaque produit et saisissez la quantité réelle. Laissez vide ce qui n'a pas été compté.</Body>
      <Input placeholder="Rechercher" value={q} onChangeText={setQ} clearButtonMode="while-editing" />
      {!list.length ? <Empty icon="cube-outline" text="Aucun produit." /> : (
        <Card style={{ gap: 12 }}>
          {list.map((i) => {
            const v = parseNum(counted[i.id] ?? '');
            const diff = v == null ? null : v - i.quantity;
            return (
              <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <ProductEmoji emoji={i.emoji} name={i.name} size={34} fallback="📦" />
                <View style={{ flex: 1 }}>
                  <Body style={{ fontWeight: '600' }}>{i.name}</Body>
                  <Body muted style={{ fontSize: 12 }}>
                    Théorique {fmtNum(i.quantity)} {i.unit}{diff ? <Text style={{ color: diff > 0 ? c.success : c.danger }}>  {diff > 0 ? '+' : ''}{fmtNum(diff)}</Text> : null}
                  </Body>
                </View>
                <TextInput value={counted[i.id] ?? ''} onChangeText={(t) => setCounted({ ...counted, [i.id]: t })} keyboardType="decimal-pad" placeholder="—"
                  placeholderTextColor={c.muted}
                  style={{ width: 70, textAlign: 'right', color: c.text, fontSize: 17, fontWeight: '600', borderBottomWidth: 1, borderColor: c.border, paddingVertical: 4 }} />
                <Text style={{ color: c.muted, width: 52 }}>{i.unit}</Text>
              </View>
            );
          })}
        </Card>
      )}
      <Button title={`Valider l'inventaire${changes.length ? ` (${changes.length})` : ''}`} onPress={validate} loading={busy} disabled={!changes.length} />
    </Screen>
  );
}
