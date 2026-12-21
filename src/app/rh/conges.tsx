import DateTimePicker from '@react-native-community/datetimepicker';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Badge, Body, Button, Card, Chip, Empty, Input, Label, Screen } from '../../components/ui';
import { isoDate } from '../../lib/ops';
import { LEAVE_LABELS, type LeaveKind, type LeaveRequest } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

const STATUS = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' } as const;
const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const days = (r: LeaveRequest) => Math.round((new Date(r.ends_on).getTime() - new Date(r.starts_on).getTime()) / 864e5) + 1;

/** Congés et absences : demande, validation par les responsables, notification. */
export default function Conges() {
  const { company, can, memberName } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const uid = session!.user.id;
  const manage = can('ops_manage');
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<LeaveKind>('conges');
  const [start, setStart] = useState(new Date());
  const [end, setEnd] = useState(new Date());
  const [reason, setReason] = useState('');

  const { data } = useLive(async () => {
    const { data } = await supabase.from('leave_requests').select('*').eq('company_id', company!.id).order('starts_on', { ascending: false }).limit(200);
    return (data ?? []) as LeaveRequest[];
  }, ['leave_requests'], company?.id);

  async function send() {
    if (end < start) return Alert.alert('Dates', 'La fin doit être après le début.');
    const { error } = await supabase.from('leave_requests').insert({ company_id: company!.id, kind, starts_on: isoDate(start), ends_on: isoDate(end), reason: reason.trim() });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setAdding(false); setReason('');
    Alert.alert('Demande envoyée', 'Vous serez notifié(e) de la réponse.');
  }
  async function decide(r: LeaveRequest, status: 'acceptee' | 'refusee') {
    const { error } = await supabase.from('leave_requests').update({ status }).eq('id', r.id);
    if (error) Alert.alert('Erreur', errorMessage(error));
  }
  function cancel(r: LeaveRequest) {
    Alert.alert('Annuler la demande ?', undefined, [
      { text: 'Non', style: 'cancel' },
      { text: 'Annuler la demande', style: 'destructive', onPress: async () => { const { error } = await supabase.from('leave_requests').delete().eq('id', r.id); if (error) Alert.alert('Erreur', errorMessage(error)); } },
    ]);
  }

  const today = isoDate(new Date());
  const pending = (data ?? []).filter((r) => r.status === 'en_attente' && r.user_id !== uid);
  const upcoming = (data ?? []).filter((r) => r.status === 'acceptee' && r.ends_on >= today && r.user_id !== uid).reverse();
  const mine = (data ?? []).filter((r) => r.user_id === uid);
  const color = (r: LeaveRequest) => (r.status === 'acceptee' ? c.success : r.status === 'refusee' ? c.danger : c.warning);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Congés et absences' }} />
      {adding ? (
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(LEAVE_LABELS) as LeaveKind[]).map((k) => <Chip key={k} label={LEAVE_LABELS[k]} active={kind === k} onPress={() => setKind(k)} />)}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Body>Du</Body><DateTimePicker value={start} mode="date" locale="fr-FR" onChange={(_, d) => { if (d) { setStart(d); if (d > end) setEnd(d); } }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Body>Au</Body><DateTimePicker value={end} mode="date" locale="fr-FR" minimumDate={start} onChange={(_, d) => d && setEnd(d)} />
          </View>
          <Input label="Motif (facultatif)" value={reason} onChangeText={setReason} multiline />
          <Button title="Envoyer la demande" onPress={send} />
          <Button variant="ghost" title="Annuler" onPress={() => setAdding(false)} />
        </Card>
      ) : <Button icon="add" title="Demander une absence" onPress={() => setAdding(true)} />}

      {manage ? (
        <>
          <Label>À valider</Label>
          {!pending.length ? <Body muted>Aucune demande en attente.</Body> : pending.map((r) => (
            <Card key={r.id} style={{ gap: 8 }}>
              <Body style={{ fontWeight: '600', fontSize: 16 }}>{memberName(r.user_id)} · {LEAVE_LABELS[r.kind]}</Body>
              <Body muted>Du {fmt(r.starts_on)} au {fmt(r.ends_on)} · {days(r)} jour(s){r.reason ? ` · ${r.reason}` : ''}</Body>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}><Button icon="checkmark" title="Accepter" onPress={() => decide(r, 'acceptee')} /></View>
                <View style={{ flex: 1 }}><Button variant="secondary" icon="close" title="Refuser" onPress={() => decide(r, 'refusee')} /></View>
              </View>
            </Card>
          ))}
          <Label>Absences à venir</Label>
          {!upcoming.length ? <Body muted>Aucune absence prévue.</Body> : upcoming.map((r) => (
            <Card key={r.id} style={{ gap: 2 }}>
              <Body style={{ fontWeight: '600' }}>{memberName(r.user_id)} · {LEAVE_LABELS[r.kind]}</Body>
              <Body muted>Du {fmt(r.starts_on)} au {fmt(r.ends_on)} · {days(r)} jour(s)</Body>
            </Card>
          ))}
        </>
      ) : null}

      <Label>Mes demandes</Label>
      {!mine.length ? <Empty icon="airplane-outline" text="Aucune demande." /> : mine.map((r) => (
        <Card key={r.id} onPress={r.status === 'en_attente' ? () => cancel(r) : undefined} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Body style={{ fontWeight: '600' }}>{LEAVE_LABELS[r.kind]} · {days(r)} jour(s)</Body>
            <Badge label={STATUS[r.status]} color={color(r)} />
          </View>
          <Body muted>Du {fmt(r.starts_on)} au {fmt(r.ends_on)}{r.reason ? ` · ${r.reason}` : ''}</Body>
        </Card>
      ))}
    </Screen>
  );
}
