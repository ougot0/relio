import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { ProductEmoji } from '../../components/EmojiPicker';
import { Badge, Body, Button, Card, Chip, Empty, HeaderButton, Input, Label, Row, Screen } from '../../components/ui';
import { shareText } from '../../lib/share';
import { fmtEuro, fmtNum, isLow, stockValue, toOrder, type StockItem, type Supplier } from '../../lib/stock';
import { toCsv } from '../../lib/ops';
import { supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { display, useColors } from '../../theme';

type Filter = 'tout' | 'commander' | 'bas';

/** Stock : articles, quantités, seuils, quantité à recommander, valeur du stock. */
export default function Stock() {
  const { company, can } = useCompany();
  const c = useColors();
  const manage = can('ops_manage');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('tout');

  const { data } = useLive(async () => {
    const [i, s] = await Promise.all([
      supabase.from('stock_items').select('*').eq('company_id', company!.id).order('name'),
      supabase.from('suppliers').select('id, name').eq('company_id', company!.id),
    ]);
    return { items: (i.data ?? []) as StockItem[], suppliers: (s.data ?? []) as Pick<Supplier, 'id' | 'name'>[] };
  }, ['stock_items', 'suppliers'], company?.id);

  const items = data?.items ?? [];
  const cats = [...new Set(items.map((i) => i.category).filter(Boolean))].sort();
  const reorder = items.filter((i) => toOrder(i) > 0);
  const low = items.filter(isLow);
  const value = stockValue(items);
  const supplier = (id: string | null) => data?.suppliers.find((s) => s.id === id)?.name ?? '';
  const list = items.filter((i) =>
    (!q || `${i.name} ${i.category} ${i.location} ${i.barcode}`.toLowerCase().includes(q.toLowerCase()))
    && (!cat || i.category === cat)
    && (filter === 'tout' || (filter === 'bas' ? isLow(i) : toOrder(i) > 0)));

  async function exportCsv() {
    await shareText(`stock-${company!.name}.csv`, toCsv([
      ['Produit', 'Catégorie', 'Quantité en stock', 'Unité', 'Seuil d\'alerte', 'Stock idéal', 'À recommander', 'Prix unitaire (€)', 'Valeur (€)', 'Fournisseur', 'Emplacement'],
      ...items.map((i) => [i.name, i.category, fmtNum(i.quantity), i.unit, fmtNum(i.min_quantity), i.par_quantity == null ? '' : fmtNum(i.par_quantity),
        fmtNum(toOrder(i)), i.price == null ? '' : fmtNum(i.price), i.price == null ? '' : fmtNum(i.price * i.quantity), supplier(i.supplier_id), i.location]),
    ]));
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Stock', headerRight: () => (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <HeaderButton icon="share-outline" label="Exporter" onPress={exportCsv} />
          {manage ? <HeaderButton icon="add-circle-outline" label="Nouveau produit" onPress={() => router.push('/stock/item')} /> : null}
        </View>
      ) }} />

      <Card style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        {[
          [String(items.length), 'produits'],
          [String(low.length), 'stock bas'],
          [String(reorder.length), 'à recommander'],
          ...(value > 0 ? [[fmtEuro(value), 'valeur']] : []),
        ].map(([v, l]) => (
          <View key={l} style={{ alignItems: 'center', gap: 2 }}>
            <Text style={{ color: l === 'stock bas' && low.length ? c.danger : c.text, fontSize: 20, fontFamily: display }}>{v}</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>{l}</Text>
          </View>
        ))}
      </Card>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button icon="cart-outline" title={`Commander${reorder.length ? ` (${reorder.length})` : ''}`} onPress={() => router.push('/stock/order')} /></View>
        <View style={{ flex: 1 }}><Button variant="secondary" icon="clipboard-outline" title="Inventaire" onPress={() => router.push('/stock/inventory')} /></View>
      </View>
      {manage ? <Row icon="scan-outline" title="Scanner une livraison" subtitle="Photo d'un bon, d'une facture ou d'une étagère" onPress={() => router.push('/stock/scan')} /> : null}
      <Row icon="receipt-outline" title="Bons de commande" subtitle="Suivi des commandes et réception" onPress={() => router.push('/stock/orders')} />
      <Row icon="people-outline" title="Fournisseurs" subtitle="Contacts, appel, e-mail" onPress={() => router.push('/stock/suppliers')} />

      <Label>Produits</Label>
      <Input placeholder="Rechercher un produit" value={q} onChangeText={setQ} clearButtonMode="while-editing" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="Tout" active={filter === 'tout'} onPress={() => setFilter('tout')} />
        <Chip label="À recommander" active={filter === 'commander'} onPress={() => setFilter('commander')} />
        <Chip label="Stock bas" active={filter === 'bas'} onPress={() => setFilter('bas')} color={c.danger} />
      </View>
      {cats.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {cats.map((k) => <Chip key={k} label={k} active={cat === k} onPress={() => setCat(cat === k ? null : k)} />)}
        </View>
      ) : null}

      {!list.length ? (
        <Empty icon="cube-outline" text={items.length ? 'Aucun produit pour ce filtre.' : manage ? 'Ajoutez vos produits avec le bouton + : nom, quantité en stock, seuil d\'alerte, prix (facultatif).' : 'Aucun produit en stock pour le moment.'} />
      ) : list.map((i) => {
        const n = toOrder(i);
        return (
          <Card key={i.id} onPress={() => router.push(`/stock/${i.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <ProductEmoji emoji={i.emoji} name={i.name} size={44} fallback="📦" />
            <View style={{ flex: 1, gap: 3 }}>
              <Body style={{ fontWeight: '600', fontSize: 16 }}>{i.name}</Body>
              <Body muted style={{ fontSize: 13 }}>
                {[i.category, supplier(i.supplier_id), i.price != null ? `${fmtEuro(i.price)} / ${i.unit}` : ''].filter(Boolean).join(' · ') || 'Touchez pour gérer'}
              </Body>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {isLow(i) ? <Badge label="Stock bas" color={c.danger} /> : null}
                {n > 0 ? <Badge label={`À recommander : ${fmtNum(n)} ${i.unit}`} color={c.warning} /> : null}
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: isLow(i) ? c.danger : c.text, fontSize: 22, fontFamily: display }}>{fmtNum(i.quantity)}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }}>{i.unit}</Text>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
