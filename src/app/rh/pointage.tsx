import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Avatar, Body, Button, Card, Chip, Empty, HeaderButton, Label, Screen } from '../../components/ui';
import { toCsv } from '../../lib/ops';
import { shareText } from '../../lib/share';
import { fmtHours, hoursBetween, type TimeEntry } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { display, useColors } from '../../theme';

const hhmm = (s: string) => new Date(s).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
function monday(offset: number) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return d;
}

/** Pointage : arrivée / départ à l'heure du serveur, heures de la semaine, export pour la paie. */
export default function Pointage() {
  const { company, can, memberName, member } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const uid = session!.user.id;
  const manage = can('ops_manage');
  const [week, setWeek] = useState(0);
  const [team, setTeam] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const from = useMemo(() => monday(week), [week]);
  const to = useMemo(() => { const d = new Date(from); d.setDate(d.getDate() + 7); return d; }, [from]);

  const { data } = useLive(async () => {
    const [w, open] = await Promise.all([
      supabase.from('time_entries').select('*').eq('company_id', company!.id).gte('clock_in', from.toISOString()).lt('clock_in', to.toISOString()).order('clock_in', { ascending: false }),
      supabase.from('time_entries').select('*').eq('company_id', company!.id).is('clock_out', null),
    ]);
    return { week: (w.data ?? []) as TimeEntry[], open: (open.data ?? []) as TimeEntry[] };
  }, ['time_entries'], company?.id, [from.getTime()]);

  const mine = data?.open.find((e) => e.user_id === uid);
  async function clock() {
    setBusy(true);
    const { error } = mine
      ? await supabase.from('time_entries').update({ clock_out: new Date().toISOString() }).eq('id', mine.id)
      : await supabase.from('time_entries').insert({ company_id: company!.id });
    setBusy(false);
    if (error) Alert.alert('Erreur', errorMessage(error));
  }

  const entries = (data?.week ?? []).filter((e) => team || e.user_id === uid);
  const totals = new Map<string, number>();
  for (const e of data?.week ?? []) totals.set(e.user_id, (totals.get(e.user_id) ?? 0) + hoursBetween(e.clock_in, e.clock_out));
  const label = week === 0 ? 'Cette semaine' : `Semaine du ${from.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;

  async function exportCsv() {
    await shareText(`pointage-${from.toISOString().slice(0, 10)}.csv`, toCsv([
      ['Membre', 'Date', 'Arrivée', 'Départ', 'Durée (h)'],
      ...(data?.week ?? []).slice().reverse().map((e) => [memberName(e.user_id), new Date(e.clock_in).toLocaleDateString('fr-FR'), hhmm(e.clock_in),
        e.clock_out ? hhmm(e.clock_out) : '', hoursBetween(e.clock_in, e.clock_out).toFixed(2).replace('.', ',')]),
    ]));
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Pointage', headerRight: manage ? () => <HeaderButton icon="share-outline" label="Exporter" onPress={exportCsv} /> : undefined }} />
      <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
        <Text style={{ color: c.muted }}>{mine ? `Arrivé(e) à ${hhmm(mine.clock_in)}` : 'Vous n\'êtes pas pointé(e)'}</Text>
        <Text style={{ color: c.text, fontSize: 44, fontFamily: display }}>{mine ? fmtHours(hoursBetween(mine.clock_in, null)) : new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
        <View style={{ alignSelf: 'stretch' }}>
          <Button icon={mine ? 'log-out-outline' : 'log-in-outline'} variant={mine ? 'danger' : 'primary'} title={mine ? 'Pointer mon départ' : 'Pointer mon arrivée'} onPress={clock} loading={busy} />
        </View>
        <Body muted style={{ fontSize: 13 }}>Mes heures · {label.toLowerCase()} : {fmtHours(totals.get(uid) ?? 0)}</Body>
      </Card>

      {manage && data?.open.length ? (
        <>
          <Label>Présents maintenant</Label>
          <Card style={{ gap: 10 }}>
            {data.open.map((e) => (
              <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Avatar path={member(e.user_id)?.profile?.avatar_path} name={memberName(e.user_id)} size={30} />
                <Body style={{ flex: 1 }}>{memberName(e.user_id)}</Body>
                <Body muted>depuis {hhmm(e.clock_in)}</Body>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Chip label="‹" onPress={() => setWeek(week - 1)} />
        <Body style={{ fontWeight: '600' }}>{label}</Body>
        <Chip label="›" onPress={() => setWeek(week + 1)} />
      </View>
      {manage ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Mes pointages" active={!team} onPress={() => setTeam(false)} />
          <Chip label="Toute l'équipe" active={team} onPress={() => setTeam(true)} />
        </View>
      ) : null}
      {team && totals.size ? (
        <Card style={{ gap: 8 }}>
          {[...totals.entries()].map(([u, h]) => (
            <View key={u} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Body>{memberName(u)}</Body><Body style={{ fontWeight: '600' }}>{fmtHours(h)}</Body>
            </View>
          ))}
        </Card>
      ) : null}
      {!entries.length ? <Empty icon="time-outline" text="Aucun pointage cette semaine." /> : entries.map((e) => (
        <Card key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Body style={{ fontWeight: '600' }}>{team ? `${memberName(e.user_id)} · ` : ''}{new Date(e.clock_in).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}</Body>
            <Body muted style={{ fontSize: 13 }}>{hhmm(e.clock_in)} → {e.clock_out ? hhmm(e.clock_out) : 'en cours'}</Body>
          </View>
          <Body style={{ fontWeight: '600' }}>{fmtHours(hoursBetween(e.clock_in, e.clock_out))}</Body>
        </Card>
      ))}
    </Screen>
  );
}
