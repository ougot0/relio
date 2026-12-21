import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Badge, Chip, Empty, HeaderButton, Row, Screen } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { PRIORITY, STATUS } from '../../lib/taskMeta';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import type { Task, TaskStatus } from '../../types';

export default function Tasks() {
  const { company, memberName } = useCompany();
  const { session } = useAuth();
  const [status, setStatus] = useState<TaskStatus>('a_faire');
  const [mine, setMine] = useState(false);
  const { data } = useLive(async () => {
    const { data } = await supabase.from('tasks').select('*').eq('company_id', company!.id).order('due_at', { nullsFirst: false }).order('created_at', { ascending: false });
    return (data ?? []) as Task[];
  }, ['tasks'], company?.id);
  const list = (data ?? []).filter((t) => t.status === status && (!mine || t.assignee_id === session?.user.id));

  return (
    <Screen>
      <Stack.Screen options={{ headerRight: () => (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <HeaderButton icon="swap-horizontal-outline" label="Consignes" onPress={() => router.push('/handovers')} />
          <HeaderButton icon="add-circle-outline" label="Nouvelle tâche" onPress={() => router.push('/task/new')} />
        </View>
      ) }} />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {(Object.keys(STATUS) as TaskStatus[]).map((s) => (
          <Chip key={s} label={`${STATUS[s]} (${(data ?? []).filter((t) => t.status === s).length})`} active={status === s} onPress={() => setStatus(s)} />
        ))}
        <Chip label="Mes tâches" active={mine} onPress={() => setMine(!mine)} />
      </View>
      {list.length === 0 ? <Empty icon="checkmark-done-outline" text="Aucune tâche." /> : list.map((t) => (
        <Row key={t.id} title={t.title}
          subtitle={[t.assignee_id ? memberName(t.assignee_id) : 'Non attribuée',
            t.due_at ? new Date(t.due_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : null].filter(Boolean).join(' · ')}
          right={<Badge label={PRIORITY[t.priority].label} color={PRIORITY[t.priority].color} />}
          onPress={() => router.push(`/task/${t.id}`)} />
      ))}
    </Screen>
  );
}
