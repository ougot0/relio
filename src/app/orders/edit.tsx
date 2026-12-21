import DateTimePicker from '@react-native-community/datetimepicker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Body, Button, Card, Chip, Input, Label, Screen } from '../../components/ui';
import { linesTotal, type CustomerOrder } from '../../lib/orders';
import { fmtEuro, parseNum } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

type Line = { label: string; qty: string; price: string };
const num = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));

/** Création / modification d'une commande client. */
export default function EditOrder() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { company, members, memberName } = useCompany();
  const c = useColors();
  const [client, setClient] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [due, setDue] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return d; });
  const [lines, setLines] = useState<Line[]>([{ label: '', qty: '1', price: '' }]);
  const [total, setTotal] = useState('');
  const [deposit, setDeposit] = useState('');
  const [note, setNote] = useState('');
  const [assigned, setAssigned] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase.from('customer_orders').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      const o = data as CustomerOrder | null;
      if (!o) return;
      setClient(o.client_name); setPhone(o.client_phone); setAddress(o.address); setDue(new Date(o.due_at));
      setLines(o.lines.length ? o.lines.map((l) => ({ label: l.label, qty: num(l.qty), price: num(l.price) })) : [{ label: '', qty: '1', price: '' }]);
      setTotal(num(o.total)); setDeposit(num(o.deposit)); setNote(o.note); setAssigned(o.assigned_to);
    });
  }, [id]);

  const parsed = lines.filter((l) => l.label.trim()).map((l) => ({ label: l.label.trim(), qty: parseNum(l.qty) ?? 1, price: parseNum(l.price) }));
  const auto = linesTotal(parsed);
  const setLine = (i: number, k: keyof Line) => (v: string) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  async function save() {
    if (!client.trim()) return Alert.alert('Client', 'Indiquez le nom du client.');
    setBusy(true);
    const row = {
      company_id: company!.id, client_name: client.trim(), client_phone: phone.trim(), address: address.trim(),
      due_at: due.toISOString(), lines: parsed, total: parseNum(total) ?? auto, deposit: parseNum(deposit), note: note.trim(), assigned_to: assigned,
    };
    const res = id ? await supabase.from('customer_orders').update(row).eq('id', id).select('id').single()
      : await supabase.from('customer_orders').insert(row).select('id').single();
    setBusy(false);
    if (res.error) return Alert.alert('Erreur', errorMessage(res.error));
    if (id) router.back(); else router.replace(`/orders/${res.data.id}`);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: id ? 'Modifier la commande' : 'Nouvelle commande' }} />
      <Input label="Client" value={client} onChangeText={setClient} placeholder="Nom du client" />
      <Input label="Téléphone (facultatif)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Input label="Adresse (livraison ou intervention, facultatif)" value={address} onChangeText={setAddress} />
      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Body>Pour le</Body>
        <DateTimePicker value={due} mode="datetime" locale="fr-FR" minuteInterval={15} onChange={(_, d) => d && setDue(d)} />
      </Card>

      <Label>Contenu</Label>
      {lines.map((l, i) => (
        <Card key={i} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}><Input placeholder="ex. Fraisier 8 parts, remplacement chauffe-eau…" value={l.label} onChangeText={setLine(i, 'label')} /></View>
            {lines.length > 1 ? (
              <Pressable onPress={() => setLines(lines.filter((_, j) => j !== i))} hitSlop={10} accessibilityLabel="Retirer la ligne">
                <Ionicons name="close-circle" size={22} color={c.muted} />
              </Pressable>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Input label="Quantité" value={l.qty} onChangeText={setLine(i, 'qty')} keyboardType="decimal-pad" /></View>
            <View style={{ flex: 1 }}><Input label="Prix unitaire € (facultatif)" value={l.price} onChangeText={setLine(i, 'price')} keyboardType="decimal-pad" /></View>
          </View>
        </Card>
      ))}
      <Button variant="secondary" icon="add" title="Ajouter une ligne" onPress={() => setLines([...lines, { label: '', qty: '1', price: '' }])} />

      <Label>Paiement</Label>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Input label={auto != null ? `Total (auto : ${fmtEuro(auto)})` : 'Total € (facultatif)'} value={total} onChangeText={setTotal} keyboardType="decimal-pad" placeholder={auto != null ? num(auto) : ''} /></View>
        <View style={{ flex: 1 }}><Input label="Acompte versé €" value={deposit} onChangeText={setDeposit} keyboardType="decimal-pad" /></View>
      </View>
      <Input label="Note (allergies, inscription sur le gâteau, code d'accès…)" value={note} onChangeText={setNote} multiline />

      <Label>Qui s'en occupe ?</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="Personne" active={!assigned} onPress={() => setAssigned(null)} />
        {members.map((m) => <Chip key={m.user_id} label={memberName(m.user_id)} active={assigned === m.user_id} onPress={() => setAssigned(m.user_id)} />)}
      </View>
      <Button title={id ? 'Enregistrer' : 'Créer la commande'} onPress={save} loading={busy} />
    </Screen>
  );
}
