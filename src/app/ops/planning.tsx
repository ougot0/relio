import DateTimePicker from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { Avatar, Body, Button, Card, Chip, Empty, Input, Label, Screen } from '../../components/ui';
import { isoDate, type Shift } from '../../lib/ops';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://gvfmafzxrdugmsffaofe.supabase.co';
const hhmm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

function monday(offset: number) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return d;
}

export default function Planning() {
  const { company, can, members, memberName, member } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const uid = session!.user.id;
  const manage = can('ops_manage');
  const [week, setWeek] = useState(0);
  const [mine, setMine] = useState(!manage);
  const [adding, setAdding] = useState(false);
  const [who, setWho] = useState<string | null>(null);
  const [start, setStart] = useState(() => { const d = new Date(); d.setHours(7, 0, 0, 0); return d; });
  const [end, setEnd] = useState(() => { const d = new Date(); d.setHours(15, 0, 0, 0); return d; });
  const [label, setLabel] = useState('');
  const from = useMemo(() => monday(week), [week]);
  const to = useMemo(() => { const d = new Date(from); d.setDate(d.getDate() + 7); return d; }, [from]);

  const { data } = useLive(async () => {
    const { data: s } = await supabase.from('shifts').select('*').eq('company_id', company!.id)
      .gte('starts_at', from.toISOString()).lt('starts_at', to.toISOString()).order('starts_at');
    return (s ?? []) as Shift[];
  }, ['shifts'], company?.id, [from.getTime()]);

  async function add() {
    const e = new Date(start); e.setHours(end.getHours(), end.getMinutes(), 0, 0);
    if (e <= start) e.setDate(e.getDate() + 1); // créneau de nuit
    const { error } = await supabase.from('shifts').insert({ company_id: company!.id, user_id: who, starts_at: start.toISOString(), ends_at: e.toISOString(), label: label.trim() });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setAdding(false); setLabel('');
  }

  function remove(s: Shift) {
    if (!manage) return;
    Alert.alert('Supprimer ce créneau ?', `${memberName(s.user_id)} · ${new Date(s.starts_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { const { error } = await supabase.from('shifts').delete().eq('id', s.id); if (error) Alert.alert('Erreur', errorMessage(error)); } },
    ]);
  }

  async function subscribe() {
    let { data: t } = await supabase.from('calendar_tokens').select('token').eq('user_id', uid).maybeSingle();
    if (!t) ({ data: t } = await supabase.from('calendar_tokens').insert({}).select('token').single());
    if (!t) return Alert.alert('Erreur', 'Impossible de créer le lien de calendrier.');
    const https = `${SUPABASE_URL}/functions/v1/calendar?token=${t.token}`;
    const webcal = https.replace(/^https:/, 'webcal:');
    Alert.alert('Synchroniser avec mon calendrier',
      'Vos créneaux et vos tâches avec échéance apparaîtront dans Calendrier (iPhone) ou Google Agenda, et se mettront à jour tout seuls. Ce lien est personnel : ne le partagez pas.', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Copier le lien (Google Agenda)', onPress: async () => { await Clipboard.setStringAsync(https); Alert.alert('Lien copié', 'Google Agenda › Autres agendas › + › À partir de l\'URL, puis collez le lien.'); } },
        { text: 'Ajouter au Calendrier iPhone', onPress: () => Linking.openURL(webcal) },
      ]);
  }

  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(from); d.setDate(d.getDate() + i); return d; });
  const shifts = (data ?? []).filter((s) => !mine || s.user_id === uid);
  const hours = shifts.filter((s) => s.user_id === uid).reduce((h, s) => h + (new Date(s.ends_at).getTime() - new Date(s.starts_at).getTime()) / 36e5, 0);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Planning' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Button variant="ghost" icon="chevron-back" title="" onPress={() => setWeek(week - 1)} />
        <Body style={{ fontWeight: '600' }}>
          Semaine du {from.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
        </Body>
        <Button variant="ghost" icon="chevron-forward" title="" onPress={() => setWeek(week + 1)} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip label="Mon planning" active={mine} onPress={() => setMine(true)} />
        <Chip label="Toute l'équipe" active={!mine} onPress={() => setMine(false)} />
      </View>
      <Body muted style={{ fontSize: 13 }}>Mes heures cette semaine : {hours.toFixed(1).replace('.', ',')} h</Body>

      {days.map((d) => {
        const list = shifts.filter((s) => isoDate(new Date(s.starts_at)) === isoDate(d));
        return (
          <View key={d.toISOString()} style={{ gap: 6 }}>
            <Label>{d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}</Label>
            {!list.length ? <Body muted style={{ fontSize: 14 }}>—</Body> : list.map((s) => (
              <Card key={s.id} onPress={manage ? () => remove(s) : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderLeftWidth: 3, borderLeftColor: s.user_id === uid ? c.gold : c.border }}>
                <Avatar path={member(s.user_id)?.profile?.avatar_path} name={memberName(s.user_id)} size={32} />
                <View style={{ flex: 1 }}>
                  <Body style={{ fontWeight: '600' }}>{memberName(s.user_id)}</Body>
                  <Body muted style={{ fontSize: 13 }}>{hhmm(new Date(s.starts_at))} – {hhmm(new Date(s.ends_at))}{s.label ? ` · ${s.label}` : ''}</Body>
                </View>
              </Card>
            ))}
          </View>
        );
      })}

      {manage ? (adding ? (
        <Card style={{ gap: 10 }}>
          <Label>Employé</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {members.map((m) => <Chip key={m.user_id} label={memberName(m.user_id)} active={who === m.user_id} onPress={() => setWho(m.user_id)} />)}
          </View>
          <Label>Début</Label>
          <DateTimePicker value={start} mode="datetime" locale="fr-FR" minuteInterval={15} onChange={(_, d) => d && setStart(d)} />
          <Label>Fin</Label>
          <DateTimePicker value={end} mode="time" locale="fr-FR" minuteInterval={15} onChange={(_, d) => d && setEnd(d)} />
          <Input placeholder="Poste (ex. Laboratoire, Comptoir)" value={label} onChangeText={setLabel} />
          <Button title="Ajouter le créneau" onPress={add} disabled={!who} />
          <Button variant="ghost" title="Annuler" onPress={() => setAdding(false)} />
        </Card>
      ) : <Button icon="add" title="Ajouter un créneau" onPress={() => setAdding(true)} />) : null}
      {!shifts.length && !manage ? <Empty icon="calendar-outline" text="Aucun créneau cette semaine." /> : null}
      <Button variant="secondary" icon="sync-outline" title="Synchroniser avec mon calendrier" onPress={subscribe} />
    </Screen>
  );
}
