import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { Empty, Row, Screen } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useLive } from '../lib/useLive';
import { useAuth } from '../providers/AuthProvider';
import { useCompany } from '../providers/CompanyProvider';

interface Notif { id: string; kind: string; title: string; body: string; ref_id: string | null; read_at: string | null; created_at: string }

export default function Notifications() {
  const { company } = useCompany();
  const { session } = useAuth();
  const { data } = useLive(async () => {
    const { data } = await supabase.from('notifications').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }).limit(100);
    return (data ?? []) as Notif[];
  }, ['notifications'], company?.id);

  useEffect(() => {
    if (!data?.some((n) => !n.read_at)) return;
    supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', session!.user.id).is('read_at', null).then();
  }, [data, session]);

  function open(n: Notif) {
    if (!n.ref_id) return;
    if (n.kind === 'library') router.push(`/item/${n.ref_id}`);
    if (n.kind === 'task') router.push(`/task/${n.ref_id}`);
    if (n.kind === 'handover') router.push('/handovers');
    if (n.kind === 'temperature') router.push('/ops/temperatures');
    if (n.kind === 'shift') router.push('/ops/planning');
    if (n.kind === 'stock') router.push(`/stock/${n.ref_id}`);
    if (n.kind === 'leave') router.push('/rh/conges');
    if (n.kind === 'overtime') router.push('/rh/heures-sup');
    if (n.kind === 'program') router.push('/program');
    if (n.kind === 'report') router.push('/admin/reports');
    if (n.kind === 'order') router.push(n.ref_id ? `/orders/${n.ref_id}` : '/orders');
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Notifications' }} />
      {!data?.length ? <Empty icon="notifications-off-outline" text="Aucune notification." /> : data.map((n) => (
        <Row key={n.id} onPress={() => open(n)} title={n.title}
          icon={n.kind === 'library' ? 'document-text-outline' : n.kind === 'task' ? 'checkmark-done-outline' : n.kind === 'temperature' ? 'thermometer-outline' : n.kind === 'shift' ? 'calendar-outline' : n.kind === 'stock' ? 'cube-outline' : n.kind === 'leave' ? 'airplane-outline' : n.kind === 'overtime' ? 'time-outline' : n.kind === 'order' ? 'receipt-outline' : n.kind === 'program' ? 'list-outline' : 'swap-horizontal-outline'}
          subtitle={`${new Date(n.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}${n.body ? ` · ${n.body}` : ''}`}
          right={!n.read_at ? undefined : null} />
      ))}
    </Screen>
  );
}
