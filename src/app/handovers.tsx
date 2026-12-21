import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Avatar, Badge, Body, Button, Card, Empty, Input, Label, Screen } from '../components/ui';
import { errorMessage, supabase } from '../lib/supabase';
import { useLive } from '../lib/useLive';
import { useAuth } from '../providers/AuthProvider';
import { useCompany } from '../providers/CompanyProvider';
import { useColors } from '../theme';
import type { Handover } from '../types';

interface Read { handover_id: string; user_id: string; read_at: string }

export default function Handovers() {
  const { company, can, member, memberName, members } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const uid = session!.user.id;
  const [shift, setShift] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const { data } = useLive(async () => {
    const [h, r] = await Promise.all([
      supabase.from('handovers').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }).limit(50),
      supabase.from('handover_reads').select('handover_id, user_id, read_at').eq('company_id', company!.id),
    ]);
    return { list: (h.data ?? []) as Handover[], reads: (r.data ?? []) as Read[] };
  }, ['handovers', 'handover_reads'], company?.id);

  async function send() {
    setBusy(true);
    const { error } = await supabase.from('handovers').insert({ company_id: company!.id, author_id: uid, shift: shift.trim(), body: body.trim() });
    setBusy(false);
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setBody(''); setShift('');
  }

  async function confirm(h: Handover) {
    const { error } = await supabase.from('handover_reads').insert({ handover_id: h.id, company_id: company!.id, user_id: uid });
    if (error) Alert.alert('Erreur', errorMessage(error));
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Transmission des consignes' }} />
      {can('handovers_write') ? (
        <Card style={{ gap: 10 }}>
          <Input placeholder="Équipe / service (ex. Équipe du soir)" value={shift} onChangeText={setShift} />
          <Input placeholder="Consignes pour l'équipe suivante…" value={body} onChangeText={setBody} multiline />
          <Button title="Transmettre" icon="send" onPress={send} loading={busy} disabled={!body.trim()} />
        </Card>
      ) : null}
      <Label>Historique</Label>
      {!data?.list.length ? <Empty icon="swap-horizontal-outline" text="Aucune consigne pour le moment." /> : data.list.map((h) => {
        const reads = data.reads.filter((r) => r.handover_id === h.id);
        const readByMe = reads.some((r) => r.user_id === uid);
        const author = member(h.author_id)?.profile;
        return (
          <Card key={h.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar path={author?.avatar_path} name={memberName(h.author_id)} size={32} />
              <View style={{ flex: 1 }}>
                <Body style={{ fontWeight: '600' }}>{memberName(h.author_id)}{h.shift ? ` · ${h.shift}` : ''}</Body>
                <Body muted style={{ fontSize: 13 }}>{new Date(h.created_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</Body>
              </View>
            </View>
            <Body>{h.body}</Body>
            <Body muted style={{ fontSize: 13 }}>
              Lu par {reads.length}/{Math.max(members.length - 1, 0)}{reads.length ? ` : ${reads.map((r) => memberName(r.user_id)).join(', ')}` : ''}
            </Body>
            {h.author_id !== uid ? (readByMe ? <Badge label="Lecture confirmée" color={c.success} /> : (
              <Button variant="secondary" icon="checkmark" title="Confirmer la lecture" onPress={() => confirm(h)} />
            )) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
