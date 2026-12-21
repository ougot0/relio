import { Stack } from 'expo-router';
import { showActionSheet } from '../../lib/dialog';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Badge, Body, Button, Card, Chip, Empty, HeaderButton, Input, Label, Screen } from '../../components/ui';
import { EQUIPMENT_KINDS, fmtDateTime, toCsv, type Equipment, type EquipmentKind, type TemperatureLog } from '../../lib/ops';
import { shareText } from '../../lib/share';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));

export default function Temperatures() {
  const { company, can, memberName } = useCompany();
  const c = useColors();
  const manage = can('ops_manage');
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<EquipmentKind>('froid');
  const [min, setMin] = useState('0');
  const [max, setMax] = useState('4');

  const { data } = useLive(async () => {
    const [e, l] = await Promise.all([
      supabase.from('equipments').select('*').eq('company_id', company!.id).order('name'),
      supabase.from('temperature_logs').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }).limit(300),
    ]);
    return { eq: (e.data ?? []) as Equipment[], logs: (l.data ?? []) as TemperatureLog[] };
  }, ['equipments', 'temperature_logs'], company?.id);

  function pickKind(k: EquipmentKind) {
    const d = EQUIPMENT_KINDS.find((x) => x.key === k)!;
    setKind(k); setMin(String(d.min)); setMax(String(d.max));
  }

  async function addEquipment() {
    const { error } = await supabase.from('equipments').insert({ company_id: company!.id, name: name.trim(), kind, min_temp: num(min), max_temp: num(max) });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setName(''); setAdding(false);
  }

  async function record(e: Equipment) {
    const v = num(values[e.id] ?? '');
    if (v === null || Number.isNaN(v)) return Alert.alert('Température', 'Saisissez une valeur, par exemple 3,5.');
    const { error } = await supabase.from('temperature_logs').insert({ company_id: company!.id, equipment_id: e.id, value: v, note: (notes[e.id] ?? '').trim() });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    const out = (e.min_temp !== null && v < e.min_temp) || (e.max_temp !== null && v > e.max_temp);
    if (out) Alert.alert('Hors limites', `${v} °C pour ${e.name}. Les responsables ont été alertés. Notez l'action corrective.`);
    setValues((s) => ({ ...s, [e.id]: '' })); setNotes((s) => ({ ...s, [e.id]: '' }));
  }

  function manageEquipment(e: Equipment) {
    showActionSheet(
      { title: e.name, options: ['Supprimer l\'équipement et ses relevés', 'Annuler'], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
      async (i) => {
        if (i !== 0) return;
        const { error } = await supabase.from('equipments').delete().eq('id', e.id);
        if (error) Alert.alert('Erreur', errorMessage(error));
      });
  }

  async function exportCsv() {
    if (!data) return;
    const eqName = (id: string) => data.eq.find((e) => e.id === id)?.name ?? '';
    const rows = [['Date', 'Équipement', 'Température (°C)', 'Conforme', 'Remarque', 'Relevé par'],
      ...data.logs.map((l) => [fmtDateTime(l.created_at), eqName(l.equipment_id), String(l.value).replace('.', ','), l.ok ? 'Oui' : 'NON', l.note, memberName(l.author_id)])];
    await shareText(`releves-temperature-${company!.name}.csv`, toCsv(rows));
  }

  const today = new Date(); today.setHours(0, 0, 0, 0);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Températures', headerRight: () => <HeaderButton icon="share-outline" label="Exporter" onPress={exportCsv} /> }} />
      {!data?.eq.length && !adding ? <Empty icon="thermometer-outline" text={manage ? 'Ajoutez vos frigos, congélateurs et bains-marie pour commencer les relevés.' : 'Aucun équipement configuré par votre responsable.'} /> : null}
      {data?.eq.map((e) => {
        const last = data.logs.find((l) => l.equipment_id === e.id);
        const doneToday = last && new Date(last.created_at) >= today;
        return (
          <Card key={e.id} style={{ gap: 10 }} onPress={manage ? () => manageEquipment(e) : undefined}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Body style={{ fontWeight: '600', fontSize: 17 }}>{e.name}</Body>
              <Badge label={doneToday ? 'Relevé fait' : 'À relever'} color={doneToday ? c.success : c.warning} />
            </View>
            <Body muted style={{ fontSize: 13 }}>
              Plage : {e.min_temp ?? '—'} à {e.max_temp ?? '—'} °C
              {last ? ` · Dernier : ${last.value} °C (${fmtDateTime(last.created_at)}, ${memberName(last.author_id)})` : ''}
            </Body>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Input placeholder="°C" keyboardType="numbers-and-punctuation" value={values[e.id] ?? ''} onChangeText={(t) => setValues((s) => ({ ...s, [e.id]: t }))} />
              </View>
              <View style={{ flex: 2 }}>
                <Input placeholder="Remarque / action (facultatif)" value={notes[e.id] ?? ''} onChangeText={(t) => setNotes((s) => ({ ...s, [e.id]: t }))} />
              </View>
            </View>
            <Button variant="secondary" icon="checkmark" title="Enregistrer le relevé" onPress={() => record(e)} />
          </Card>
        );
      })}
      {manage ? (adding ? (
        <Card style={{ gap: 10 }}>
          <Input label="Nom" placeholder="Frigo pâtisserie, Congélateur 1…" value={name} onChangeText={setName} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {EQUIPMENT_KINDS.map((k) => <Chip key={k.key} label={k.label} active={kind === k.key} onPress={() => pickKind(k.key)} />)}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Input label="Min (°C)" keyboardType="numbers-and-punctuation" value={min} onChangeText={setMin} /></View>
            <View style={{ flex: 1 }}><Input label="Max (°C)" keyboardType="numbers-and-punctuation" value={max} onChangeText={setMax} /></View>
          </View>
          <Button title="Ajouter l'équipement" onPress={addEquipment} disabled={!name.trim()} />
          <Button variant="ghost" title="Annuler" onPress={() => setAdding(false)} />
        </Card>
      ) : <Button variant="secondary" icon="add" title="Ajouter un équipement" onPress={() => setAdding(true)} />) : null}

      {data?.logs.length ? <Label>Historique</Label> : null}
      {data?.logs.slice(0, 40).map((l) => (
        <View key={l.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 4 }}>
          <Body style={{ flex: 1, fontSize: 14 }}>
            {data.eq.find((e) => e.id === l.equipment_id)?.name} · {fmtDateTime(l.created_at)} · {memberName(l.author_id)}{l.note ? ` — ${l.note}` : ''}
          </Body>
          <Body style={{ fontWeight: '700', color: l.ok ? c.text : c.danger }}>{l.value} °C</Body>
        </View>
      ))}
    </Screen>
  );
}
