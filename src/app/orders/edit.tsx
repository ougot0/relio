import DateTimePicker from '@react-native-community/datetimepicker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Body, Button, Card, Chip, Input, Label, Screen } from '../../components/ui';
import { SERVINGS, type CustomerOrder } from '../../lib/orders';
import { parseNum } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

const num = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));

/** Ajout / modification d'une commande : date, pour qui, description. Tout le reste est facultatif. */
export default function EditOrder() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { company, members, memberName } = useCompany();
  const c = useColors();
  const [due, setDue] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return d; });
  const [client, setClient] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState('');
  const [more, setMore] = useState(false);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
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
      setDue(new Date(o.due_at)); setClient(o.client_name); setDescription(o.description); setServings(o.servings);
      setPhone(o.client_phone); setAddress(o.address); setTotal(num(o.total)); setDeposit(num(o.deposit)); setNote(o.note); setAssigned(o.assigned_to);
      if (o.client_phone || o.address || o.total != null || o.deposit != null || o.note || o.assigned_to) setMore(true);
    });
  }, [id]);

  async function save() {
    setBusy(true);
    const row = {
      company_id: company!.id, due_at: due.toISOString(), client_name: client.trim(), description: description.trim(), servings,
      client_phone: phone.trim(), address: address.trim(), total: parseNum(total), deposit: parseNum(deposit), note: note.trim(), assigned_to: assigned,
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
      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Body>Pour le</Body>
        <DateTimePicker value={due} mode="datetime" locale="fr-FR" minuteInterval={15} onChange={(_, d) => d && setDue(d)} />
      </Card>
      <Input label="Pour qui ?" value={client} onChangeText={setClient} placeholder="ex. Mme Martin" />
      <Input label="Description" value={description} onChangeText={setDescription} multiline placeholder="ex. Gâteau mangue passion, inscription « Joyeux anniversaire Léa »" />
      <Body muted style={{ fontSize: 14 }}>Nombre de personnes</Body>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SERVINGS.map((s) => <Chip key={s} label={s} active={servings === s} onPress={() => setServings(servings === s ? '' : s)} />)}
      </View>

      <Pressable onPress={() => setMore(!more)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 }}>
        <Ionicons name={more ? 'chevron-down' : 'chevron-forward'} size={16} color={c.gold} />
        <Body style={{ color: c.gold, fontWeight: '600' }}>Plus de détails (facultatif)</Body>
      </Pressable>
      {more ? (
        <>
          <Input label="Téléphone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Input label="Adresse (livraison ou intervention)" value={address} onChangeText={setAddress} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Input label="Prix €" value={total} onChangeText={setTotal} keyboardType="decimal-pad" /></View>
            <View style={{ flex: 1 }}><Input label="Acompte versé €" value={deposit} onChangeText={setDeposit} keyboardType="decimal-pad" /></View>
          </View>
          <Input label="Note (allergies, code d'accès…)" value={note} onChangeText={setNote} multiline />
          <Label>Qui s'en occupe ?</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip label="Personne" active={!assigned} onPress={() => setAssigned(null)} />
            {members.map((m) => <Chip key={m.user_id} label={memberName(m.user_id)} active={assigned === m.user_id} onPress={() => setAssigned(m.user_id)} />)}
          </View>
        </>
      ) : null}
      <Button title={id ? 'Enregistrer' : 'Ajouter la commande'} onPress={save} loading={busy} />
    </Screen>
  );
}
