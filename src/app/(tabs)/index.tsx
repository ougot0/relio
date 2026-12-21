import { router, Stack } from 'expo-router';
import { View } from 'react-native';
import { Badge, Body, Card, Empty, HeaderButton, Label, Row, Screen, Title } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { tradeLabel } from '../../trades';
import { useColors } from '../../theme';
import type { Handover, Task } from '../../types';
import { PRIORITY } from '../../lib/taskMeta';

export default function Home() {
  const { company, memberName } = useCompany();
  const { profile, session } = useAuth();
  const c = useColors();
  const uid = session?.user.id;
  const { data } = useLive(async () => {
    const [tasks, handovers, reads, notifs] = await Promise.all([
      supabase.from('tasks').select('*').eq('company_id', company!.id).eq('assignee_id', uid!).neq('status', 'terminee').order('due_at', { nullsFirst: false }).limit(5),
      supabase.from('handovers').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }).limit(3),
      supabase.from('handover_reads').select('handover_id').eq('company_id', company!.id).eq('user_id', uid!),
      supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', uid!).is('read_at', null),
    ]);
    const read = new Set((reads.data ?? []).map((r) => r.handover_id));
    return { tasks: (tasks.data ?? []) as Task[], handovers: (handovers.data ?? []) as Handover[], read, unread: notifs.count ?? 0 };
  }, ['tasks', 'handovers', 'handover_reads', 'notifications'], company?.id, [uid]);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 48 }}>
        <View style={{ flex: 1 }}>
          <Title sub={`${company?.name ?? ''} · ${company?.trades.map(tradeLabel).join(', ') ?? ''}`}>
            Bonjour {profile?.first_name || ''}
          </Title>
        </View>
        <View style={{ flexDirection: 'row', gap: 14, paddingTop: 6 }}>
          <HeaderButton icon="search-outline" label="Rechercher" onPress={() => router.push('/search')} />
          <View>
            <HeaderButton icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} />
            {data?.unread ? <View style={{ position: 'absolute', right: 0, top: 0, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger }} /> : null}
          </View>
        </View>
      </View>

      <Label>Consignes récentes</Label>
      {data?.handovers.length ? data.handovers.map((h) => (
        <Card key={h.id} onPress={() => router.push('/handovers')}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Body muted style={{ fontSize: 13 }}>{memberName(h.author_id)}{h.shift ? ` · ${h.shift}` : ''}</Body>
            {!data.read.has(h.id) && h.author_id !== uid ? <Badge label="Non lue" color={c.accent} /> : null}
          </View>
          <Body>{h.body}</Body>
        </Card>
      )) : <Empty icon="swap-horizontal-outline" text="Aucune consigne transmise." />}
      <Row icon="swap-horizontal-outline" title="Transmettre une consigne" onPress={() => router.push('/handovers')} />

      <Label>Mes tâches</Label>
      {data?.tasks.length ? data.tasks.map((t) => (
        <Row key={t.id} icon="ellipse-outline" tint={PRIORITY[t.priority].color} title={t.title}
          subtitle={t.due_at ? `Échéance : ${new Date(t.due_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}` : PRIORITY[t.priority].label}
          onPress={() => router.push(`/task/${t.id}`)} />
      )) : <Empty icon="checkmark-done-outline" text="Aucune tâche en attente." />}
    </Screen>
  );
}
