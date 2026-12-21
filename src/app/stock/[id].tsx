import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { ProductEmoji } from '../../components/EmojiPicker';
import { Badge, Body, Button, Card, Chip, Empty, HeaderButton, Input, Label, Loading, Screen } from '../../components/ui';
import { fmtEuro, fmtNum, isLow, MOVE_LABELS, parseNum, toOrder, type MoveKind, type StockItem, type StockMovement } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { display, useColors } from '../../theme';

const KINDS: MoveKind[] = ['entree', 'sortie', 'perte', 'inventaire'];
const HINT: Record<MoveKind, string> = {
  entree: 'Quantité reçue (livraison, production)',
  sortie: 'Quantité utilisée',
  perte: 'Quantité jetée / perdue',
  inventaire: 'Quantité réellement comptée',
};

/** Fiche produit : quantité, mouvements rapides, historique. */
export default function StockDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { company, can, memberName } = useCompany();
  const c = useColors();
  const [kind, setKind] = useState<MoveKind>('sortie');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const { data, loading } = useLive(async () => {
    const [i, m] = await Promise.all([
      supabase.from('stock_items').select('*, supplier:suppliers(name)').eq('id', id).maybeSingle(),
      supabase.from('stock_movements').select('*').eq('item_id', id).order('created_at', { ascending: false }).limit(100),
    ]);
    const item = i.data as (StockItem & { supplier: { name: string } | null }) | null;
    return { item, moves: (m.data ?? []) as StockMovement[], supplier: item?.supplier ?? null };
  }, ['stock_items', 'stock_movements'], company?.id, [id]);

  if (loading) return <Loading />;
  const item = data?.item;
  if (!item) return <Screen><Empty icon="alert-circle-outline" text="Produit introuvable ou supprimé." /></Screen>;

  async function record() {
    const q = parseNum(qty);
    if (q == null || q < 0) return Alert.alert('Quantité', 'Entrez une quantité valide.');
    setBusy(true);
    const { error } = await supabase.from('stock_movements').insert({ company_id: company!.id, item_id: item!.id, kind, quantity: q, note: note.trim() });
    setBusy(false);
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setQty(''); setNote('');
  }

  const n = toOrder(item);
  const sign = (m: StockMovement) => (m.kind === 'entree' ? '+' : m.kind === 'inventaire' ? '=' : '−');
  return (
    <Screen>
      <Stack.Screen options={{ title: '', headerRight: can('ops_manage')
        ? () => <HeaderButton icon="create-outline" label="Modifier" onPress={() => router.push({ pathname: '/stock/item', params: { id: item.id } })} />
        : undefined }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <ProductEmoji emoji={item.emoji} name={item.name} size={60} fallback="📦" />
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontSize: 26, fontFamily: display }}>{item.name}</Text>
          {item.category || item.location ? <Body muted>{[item.category, item.location].filter(Boolean).join(' · ')}</Body> : null}
        </View>
      </View>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View>
            <Body muted style={{ fontSize: 13 }}>En stock</Body>
            <Text style={{ color: isLow(item) ? c.danger : c.text, fontSize: 40, fontFamily: display }}>{fmtNum(item.quantity)} <Text style={{ fontSize: 18 }}>{item.unit}</Text></Text>
          </View>
          {isLow(item) ? <Badge label="Stock bas" color={c.danger} /> : <Badge label="OK" color={c.success} />}
        </View>
        {[
          ['À recommander', n > 0 ? `${fmtNum(n)} ${item.unit}` : '—'],
          ['Seuil d\'alerte', `${fmtNum(item.min_quantity)} ${item.unit}`],
          ['Stock idéal', item.par_quantity == null ? '—' : `${fmtNum(item.par_quantity)} ${item.unit}`],
          ['Prix', item.price == null ? '—' : `${fmtEuro(item.price)} / ${item.unit}`],
          ['Valeur du stock', item.price == null ? '—' : fmtEuro(item.price * item.quantity)],
          ['Fournisseur', data?.supplier?.name ?? '—'],
          ...(item.barcode ? [['Code-barres / réf.', item.barcode]] : []),
        ].map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: c.muted }}>{k}</Text>
            <Text style={{ color: k === 'À recommander' && n > 0 ? c.warning : c.text, fontWeight: '600' }}>{v}</Text>
          </View>
        ))}
      </Card>

      <Label>Mouvement</Label>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {KINDS.map((k) => <Chip key={k} label={MOVE_LABELS[k]} active={kind === k} onPress={() => setKind(k)} />)}
        </View>
        <Input label={`${HINT[kind]} (${item.unit})`} keyboardType="decimal-pad" value={qty} onChangeText={setQty} placeholder="0" />
        <Input label="Note (facultatif)" value={note} onChangeText={setNote} placeholder="Livraison Metro, production du matin…" />
        <Button title={`Enregistrer : ${MOVE_LABELS[kind].toLowerCase()}`} onPress={record} loading={busy} disabled={!qty.trim()} />
      </Card>

      <Label>Historique</Label>
      {!data?.moves.length ? <Empty icon="time-outline" text="Aucun mouvement pour l'instant." /> : data.moves.map((m) => (
        <Card key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ width: 28, textAlign: 'center', fontSize: 18, fontWeight: '700', color: m.kind === 'entree' ? c.success : m.kind === 'inventaire' ? c.gold : c.danger }}>{sign(m)}</Text>
          <View style={{ flex: 1 }}>
            <Body style={{ fontWeight: '600' }}>{MOVE_LABELS[m.kind]} · {fmtNum(m.quantity)} {item.unit}</Body>
            <Body muted style={{ fontSize: 13 }}>
              {fmtNum(m.before)} → {fmtNum(m.after)} · {memberName(m.user_id)} · {new Date(m.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}{m.note ? ` · ${m.note}` : ''}
            </Body>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
