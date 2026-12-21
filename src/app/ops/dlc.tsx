import DateTimePicker from '@react-native-community/datetimepicker';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ActionSheetIOS, Alert, View } from 'react-native';
import { Badge, Body, Button, Card, Chip, Empty, HeaderButton, Input, Label, Screen } from '../../components/ui';
import { dlcState, fmtDate, isoDate, toCsv, type Product } from '../../lib/ops';
import { shareText } from '../../lib/share';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

const STATUS = { en_cours: 'En stock', consomme: 'Consommé', jete: 'Jeté' } as const;

export default function Dlc() {
  const { company, memberName } = useCompany();
  const c = useColors();
  const [adding, setAdding] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [name, setName] = useState('');
  const [lot, setLot] = useState('');
  const [qty, setQty] = useState('');
  const [origin, setOrigin] = useState('');
  const [days, setDays] = useState(3);
  const [dlc, setDlc] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 3); return d; });

  const { data } = useLive(async () => {
    const { data: p } = await supabase.from('products').select('*').eq('company_id', company!.id).order('dlc').limit(300);
    return (p ?? []) as Product[];
  }, ['products'], company?.id);

  function quick(n: number) {
    const d = new Date(); d.setDate(d.getDate() + n); setDays(n); setDlc(d);
  }

  async function add() {
    const { error } = await supabase.from('products').insert({ company_id: company!.id, name: name.trim(), lot: lot.trim(), quantity: qty.trim(), origin: origin.trim(), dlc: isoDate(dlc) });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setName(''); setLot(''); setQty(''); setOrigin(''); setAdding(false);
  }

  function act(p: Product) {
    ActionSheetIOS.showActionSheetWithOptions(
      { title: p.name, options: ['Marquer consommé', 'Marquer jeté', 'Remettre en stock', 'Annuler'], cancelButtonIndex: 3, destructiveButtonIndex: 1 },
      async (i) => {
        const status = (['consomme', 'jete', 'en_cours'] as const)[i];
        if (!status) return;
        const { error } = await supabase.from('products').update({ status }).eq('id', p.id);
        if (error) Alert.alert('Erreur', errorMessage(error));
      });
  }

  async function exportCsv() {
    if (!data) return;
    await shareText(`tracabilite-${company!.name}.csv`, toCsv([
      ['Produit', 'Lot', 'Quantité', 'Origine / fournisseur', 'Fabriqué / ouvert le', 'DLC', 'Statut', 'Saisi par'],
      ...data.map((p) => [p.name, p.lot, p.quantity, p.origin, p.made_on, p.dlc, STATUS[p.status], memberName(p.created_by)]),
    ]));
  }

  const list = (data ?? []).filter((p) => showAll || p.status === 'en_cours');
  const color = (p: Product) => (p.status !== 'en_cours' ? c.muted : { depassee: c.danger, bientot: c.warning, ok: c.success }[dlcState(p.dlc)]);
  const label = (p: Product) => (p.status !== 'en_cours' ? STATUS[p.status] : { depassee: 'DLC dépassée', bientot: 'À consommer vite', ok: 'OK' }[dlcState(p.dlc)]);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Traçabilité et DLC', headerRight: () => <HeaderButton icon="share-outline" label="Exporter" onPress={exportCsv} /> }} />
      {adding ? (
        <Card style={{ gap: 10 }}>
          <Input label="Produit" placeholder="Crème pâtissière, Saumon…" value={name} onChangeText={setName} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Input label="N° de lot" value={lot} onChangeText={setLot} /></View>
            <View style={{ flex: 1 }}><Input label="Quantité" placeholder="2 kg" value={qty} onChangeText={setQty} /></View>
          </View>
          <Input label="Origine / fournisseur" placeholder="Fait maison, Metro…" value={origin} onChangeText={setOrigin} />
          <Label>DLC</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[1, 2, 3, 5, 7].map((n) => <Chip key={n} label={`J+${n}`} active={days === n} onPress={() => quick(n)} />)}
          </View>
          <DateTimePicker value={dlc} mode="date" locale="fr-FR" onChange={(_, d) => { if (d) { setDlc(d); setDays(0); } }} />
          <Button title="Enregistrer" onPress={add} disabled={!name.trim()} />
          <Button variant="ghost" title="Annuler" onPress={() => setAdding(false)} />
        </Card>
      ) : <Button icon="add" title="Ajouter un produit" onPress={() => setAdding(true)} />}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="En stock" active={!showAll} onPress={() => setShowAll(false)} />
        <Chip label="Tout l'historique" active={showAll} onPress={() => setShowAll(true)} />
      </View>
      {!list.length ? <Empty icon="pricetag-outline" text="Aucun produit suivi. Enregistrez vos préparations et produits ouverts avec leur DLC." /> : list.map((p) => (
        <Card key={p.id} onPress={() => act(p)} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Body style={{ fontWeight: '600', fontSize: 16, flex: 1 }}>{p.name}{p.quantity ? ` · ${p.quantity}` : ''}</Body>
            <Badge label={label(p)} color={color(p)} />
          </View>
          <Body muted style={{ fontSize: 13 }}>
            DLC {fmtDate(p.dlc)}{p.lot ? ` · Lot ${p.lot}` : ''}{p.origin ? ` · ${p.origin}` : ''} · {memberName(p.created_by)}
          </Body>
        </Card>
      ))}
    </Screen>
  );
}
