import * as Clipboard from 'expo-clipboard';
import { Stack } from 'expo-router';
import { shareMessage } from '../../lib/share';
import { showActionSheet } from '../../lib/dialog';
import { useEffect, useState } from 'react';
import { Alert, Linking, Text, TextInput, View } from 'react-native';
import { ProductEmoji } from '../../components/EmojiPicker';
import { Body, Button, Card, Empty, Label, Screen } from '../../components/ui';
import { fmtEuro, fmtNum, orderText, parseNum, toOrder, type OrderLine, type StockItem, type Supplier } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { SupplierLogo } from '../../components/SupplierLogo';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

/** Liste de commande : produits à recommander, regroupés par fournisseur, envoi par e-mail / SMS / WhatsApp. */
export default function Order() {
  const { company, can } = useCompany();
  const c = useColors();
  const manage = can('ops_manage');
  const [qty, setQty] = useState<Record<string, string>>({});

  const { data } = useLive(async () => {
    const [i, s] = await Promise.all([
      supabase.from('stock_items').select('*').eq('company_id', company!.id).order('name'),
      supabase.from('suppliers').select('*').eq('company_id', company!.id),
    ]);
    return { items: ((i.data ?? []) as StockItem[]).filter((x) => toOrder(x) > 0), suppliers: (s.data ?? []) as Supplier[] };
  }, ['stock_items', 'suppliers'], company?.id);

  useEffect(() => {
    if (!data) return;
    setQty((prev) => Object.fromEntries(data.items.map((i) => [i.id, prev[i.id] ?? String(fmtNum(toOrder(i)))])));
  }, [data]);

  const groups = new Map<string, { supplier: Supplier | null; items: StockItem[] }>();
  for (const i of data?.items ?? []) {
    const k = i.supplier_id ?? '';
    if (!groups.has(k)) groups.set(k, { supplier: data!.suppliers.find((s) => s.id === i.supplier_id) ?? null, items: [] });
    groups.get(k)!.items.push(i);
  }

  const linesOf = (items: StockItem[]): OrderLine[] => items
    .map((i) => ({ item_id: i.id, name: i.name, qty: parseNum(qty[i.id] ?? '') ?? 0, unit: i.unit, price: i.price }))
    .filter((l) => l.qty > 0);

  async function send(supplier: Supplier | null, items: StockItem[]) {
    const lines = linesOf(items);
    if (!lines.length) return Alert.alert('Commande vide', 'Indiquez au moins une quantité.');
    const text = orderText(company!.name, supplier?.contact || supplier?.name || '', lines);
    const subject = `Commande ${company!.name}`;
    const options: { label: string; run: () => Promise<unknown>; done?: string }[] = [];
    if (supplier?.website) options.push({
      label: `Commander sur ${supplier.name} (app ou site)`,
      run: async () => {
        await Clipboard.setStringAsync(lines.map((l) => `${fmtNum(l.qty)} ${l.unit} ${l.name}`).join('\n'));
        await Linking.openURL(supplier.website);
      },
      done: `Votre liste a été copiée : chez ${supplier.name}, cherchez chaque produit ou collez la liste dans le panier ou les notes de commande.`,
    });
    if (supplier?.email) options.push({ label: `E-mail à ${supplier.email}`, run: () => Linking.openURL(`mailto:${supplier.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`) });
    if (supplier?.phone) options.push({ label: `SMS au ${supplier.phone}`, run: () => Linking.openURL(`sms:${supplier.phone.replace(/[^+\d]/g, '')}&body=${encodeURIComponent(text)}`) });
    options.push({ label: 'WhatsApp, Messages, autre…', run: () => shareMessage(text) });
    showActionSheet(
      { title: 'Envoyer la commande', options: [...options.map((o) => o.label), 'Annuler'], cancelButtonIndex: options.length },
      async (k) => {
        const o = options[k];
        if (!o) return;
        await o.run();
        if (!manage) { if (o.done) Alert.alert('Liste copiée', o.done); return; }
        const { error } = await supabase.from('purchase_orders').insert({ company_id: company!.id, supplier_id: supplier?.id ?? null, lines });
        if (error) Alert.alert('Erreur', errorMessage(error));
        else Alert.alert('Commande enregistrée', `${o.done ? `${o.done}\n\n` : ''}Retrouvez-la dans « Bons de commande ». À la livraison, marquez-la reçue : le stock sera mis à jour.`);
      });
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Liste de commande' }} />
      {!groups.size ? <Empty icon="checkmark-circle-outline" text="Rien à recommander : tous les stocks sont au-dessus du seuil ou au stock idéal." /> : null}
      {[...groups.values()].map(({ supplier, items }) => {
        const lines = linesOf(items);
        const total = lines.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0);
        return (
          <View key={supplier?.id ?? 'none'} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {supplier ? <SupplierLogo name={supplier.name} site={supplier.website} size={26} /> : null}
              <Label>{supplier?.name ?? 'Sans fournisseur'}</Label>
            </View>
            <Card style={{ gap: 10 }}>
              {items.map((i) => (
                <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ProductEmoji emoji={i.emoji} name={i.name} size={34} fallback="📦" />
                  <View style={{ flex: 1 }}>
                    <Body style={{ fontWeight: '600' }}>{i.name}</Body>
                    <Body muted style={{ fontSize: 12 }}>En stock {fmtNum(i.quantity)} {i.unit}{i.par_quantity != null ? ` · idéal ${fmtNum(i.par_quantity)}` : ''}</Body>
                  </View>
                  <TextInput value={qty[i.id] ?? ''} onChangeText={(v) => setQty({ ...qty, [i.id]: v })} keyboardType="decimal-pad"
                    style={{ width: 70, textAlign: 'right', color: c.text, fontSize: 17, fontWeight: '600', borderBottomWidth: 1, borderColor: c.border, paddingVertical: 4 }} />
                  <Text style={{ color: c.muted, width: 52 }}>{i.unit}</Text>
                </View>
              ))}
              {total > 0 ? <Body muted style={{ textAlign: 'right' }}>Montant estimé : {fmtEuro(total)}</Body> : null}
              <Button icon="send-outline" title="Envoyer la commande" onPress={() => send(supplier, items)} />
            </Card>
          </View>
        );
      })}
    </Screen>
  );
}
