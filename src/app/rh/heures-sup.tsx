import DateTimePicker from '@react-native-community/datetimepicker';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Body, Button, Card, Chip, Empty, Input, Label, Screen } from '../../components/ui';
import { isoDate, toCsv } from '../../lib/ops';
import { shareText } from '../../lib/share';
import { OVERTIME_LABELS, fmtNum, monthStart, overtimeTotals, parseNum, type OvertimeEntry, type OvertimeStatus } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

const QUICK = [0.5, 1, 1.5, 2, 3];
const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const h = (n: number) => `${fmtNum(n)} h`;

/** Heures supplémentaires : chacun note les siennes, les responsables voient tout par employé et par mois. */
export default function HeuresSup() {
  const { company, can, memberName } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const uid = session!.user.id;
  const manage = can('ops_manage');
  const [offset, setOffset] = useState(0);
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(new Date());
  const [hours, setHours] = useState('');
  const [note, setNote] = useState('');
  const [view, setView] = useState<'equipe' | 'moi'>(manage ? 'equipe' : 'moi');
  const [open, setOpen] = useState<string | null>(null);

  const from = monthStart(new Date(), offset);
  const to = monthStart(new Date(), offset + 1);
  const monthLabel = new Date(`${from}T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  const { data } = useLive(async () => {
    const { data } = await supabase.from('overtime_entries').select('*').eq('company_id', company!.id)
      .gte('work_date', from).lt('work_date', to).order('work_date', { ascending: false }).limit(1000);
    return (data ?? []) as OvertimeEntry[];
  }, ['overtime_entries'], company?.id, [from]);

  const all = data ?? [];
  const mine = all.filter((e) => e.user_id === uid);
  const myTotal = overtimeTotals(mine)[0]?.hours ?? 0;
  const totals = overtimeTotals(all);
  const teamTotal = totals.reduce((s, t) => s + t.hours, 0);
  const pending = all.filter((e) => e.status === 'a_valider' && e.user_id !== uid);
  const color = (s: OvertimeStatus) => (s === 'validee' ? c.success : s === 'refusee' ? c.danger : c.warning);

  async function save() {
    const n = parseNum(hours);
    if (!n || n <= 0 || n > 24) return Alert.alert('Heures', 'Indiquez un nombre d\u2019heures entre 0,5 et 24.');
    const { error } = await supabase.from('overtime_entries').insert({ company_id: company!.id, work_date: isoDate(date), hours: n, note: note.trim() });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setAdding(false); setHours(''); setNote(''); setDate(new Date());
  }
  async function decide(e: OvertimeEntry, status: OvertimeStatus) {
    const { error } = await supabase.from('overtime_entries').update({ status }).eq('id', e.id);
    if (error) Alert.alert('Erreur', errorMessage(error));
  }
  function remove(e: OvertimeEntry) {
    Alert.alert('Supprimer ces heures ?', `${fmtDay(e.work_date)} · ${h(Number(e.hours))}`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { const { error } = await supabase.from('overtime_entries').delete().eq('id', e.id); if (error) Alert.alert('Erreur', errorMessage(error)); } },
    ]);
  }
  function exportCsv() {
    shareText(`heures-sup-${from.slice(0, 7)}.csv`, toCsv([
      ['Employé', 'Date', 'Heures', 'Statut', 'Note'],
      ...[...all].sort((a, b) => memberName(a.user_id).localeCompare(memberName(b.user_id)) || a.work_date.localeCompare(b.work_date))
        .map((e) => [memberName(e.user_id), e.work_date, String(e.hours).replace('.', ','), OVERTIME_LABELS[e.status], e.note]),
    ]));
  }

  const entryRow = (e: OvertimeEntry, showName: boolean) => {
    const canDelete = manage || (e.user_id === uid && e.status === 'a_valider');
    return (
      <Card key={e.id} onPress={canDelete ? () => remove(e) : undefined} style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Body style={{ fontWeight: '600' }}>{showName ? `${memberName(e.user_id)} · ` : ''}{fmtDay(e.work_date)}</Body>
          <Body style={{ fontWeight: '700' }}>{h(Number(e.hours))}</Body>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <Body muted style={{ flex: 1 }}>{e.note || ' '}</Body>
          <Badge label={OVERTIME_LABELS[e.status]} color={color(e.status)} />
        </View>
        {manage && e.status === 'a_valider' && e.user_id !== uid ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <View style={{ flex: 1 }}><Button icon="checkmark" title="Valider" onPress={() => decide(e, 'validee')} /></View>
            <View style={{ flex: 1 }}><Button variant="secondary" icon="close" title="Refuser" onPress={() => decide(e, 'refusee')} /></View>
          </View>
        ) : manage && e.status !== 'a_valider' ? (
          <Pressable onPress={() => decide(e, 'a_valider')}><Body muted style={{ fontSize: 13 }}>Remettre à valider</Body></Pressable>
        ) : null}
      </Card>
    );
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Heures sup', headerRight: manage && all.length ? () => (
        <Pressable onPress={exportCsv} hitSlop={10} accessibilityLabel="Exporter"><Ionicons name="share-outline" size={22} color={c.text} /></Pressable>
      ) : undefined }} />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => setOffset(offset - 1)} hitSlop={12} accessibilityLabel="Mois précédent"><Ionicons name="chevron-back" size={24} color={c.text} /></Pressable>
        <Body style={{ fontWeight: '600', fontSize: 17, textTransform: 'capitalize' }}>{monthLabel}</Body>
        <Pressable onPress={() => offset < 0 && setOffset(offset + 1)} hitSlop={12} accessibilityLabel="Mois suivant" style={{ opacity: offset < 0 ? 1 : 0.3 }}><Ionicons name="chevron-forward" size={24} color={c.text} /></Pressable>
      </View>

      <Card style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <View style={{ alignItems: 'center' }}><Body style={{ fontSize: 24, fontWeight: '700' }}>{h(myTotal)}</Body><Body muted style={{ fontSize: 13 }}>Mes heures sup</Body></View>
        {manage ? <View style={{ alignItems: 'center' }}><Body style={{ fontSize: 24, fontWeight: '700' }}>{h(teamTotal)}</Body><Body muted style={{ fontSize: 13 }}>Toute l'équipe</Body></View> : null}
        {manage ? <View style={{ alignItems: 'center' }}><Body style={{ fontSize: 24, fontWeight: '700', color: pending.length ? c.warning : c.text }}>{pending.length}</Body><Body muted style={{ fontSize: 13 }}>À valider</Body></View> : null}
      </Card>

      {adding ? (
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Body>Jour</Body><DateTimePicker value={date} mode="date" locale="fr-FR" maximumDate={new Date()} onChange={(_, d) => d && setDate(d)} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUICK.map((q) => <Chip key={q} label={h(q)} active={parseNum(hours) === q} onPress={() => setHours(String(q).replace('.', ','))} />)}
          </View>
          <Input label="Nombre d'heures" value={hours} onChangeText={setHours} keyboardType="decimal-pad" placeholder="ex. 1,5" />
          <Input label="Note (facultatif)" value={note} onChangeText={setNote} placeholder="ex. livraison tardive, inventaire…" multiline />
          <Button title="Enregistrer" onPress={save} />
          <Button variant="ghost" title="Annuler" onPress={() => setAdding(false)} />
        </Card>
      ) : <Button icon="add" title="Noter des heures sup" onPress={() => setAdding(true)} />}

      {manage ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Équipe" active={view === 'equipe'} onPress={() => setView('equipe')} />
          <Chip label="Mes heures" active={view === 'moi'} onPress={() => setView('moi')} />
        </View>
      ) : null}

      {manage && view === 'equipe' ? (
        <>
          {pending.length ? <><Label>À valider</Label>{pending.map((e) => entryRow(e, true))}</> : null}
          <Label>Par employé</Label>
          {!totals.length ? <Empty icon="time-outline" text="Aucune heure sup ce mois-ci." /> : totals.map((t) => (
            <View key={t.user_id} style={{ gap: 8 }}>
              <Card onPress={() => setOpen(open === t.user_id ? null : t.user_id)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Body style={{ fontWeight: '600', fontSize: 16 }}>{memberName(t.user_id)}</Body>
                  <Body muted style={{ fontSize: 13 }}>{t.count} jour(s) noté(s)</Body>
                </View>
                <Body style={{ fontWeight: '700', fontSize: 18, marginRight: 8 }}>{h(t.hours)}</Body>
                <Ionicons name={open === t.user_id ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
              </Card>
              {open === t.user_id ? all.filter((e) => e.user_id === t.user_id).map((e) => entryRow(e, false)) : null}
            </View>
          ))}
        </>
      ) : (
        <>
          <Label>Mes heures de {monthLabel}</Label>
          {!mine.length ? <Empty icon="time-outline" text="Aucune heure sup notée ce mois-ci." /> : mine.map((e) => entryRow(e, false))}
          {!manage ? <Body muted style={{ fontSize: 13 }}>Votre responsable valide vos heures. Le récapitulatif lui est envoyé le 1er de chaque mois.</Body> : null}
        </>
      )}
    </Screen>
  );
}
