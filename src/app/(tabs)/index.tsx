import { router, Stack } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSignedUrl } from '../../lib/files';
import { Badge, Body, Card, Empty, HeaderButton, Label, Row, Screen, Title } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { tradeLabel } from '../../trades';
import { display, useColors } from '../../theme';
import type { Handover, Task } from '../../types';
import { PRIORITY } from '../../lib/taskMeta';

export default function Home() {
  const { company, memberName, membership, can } = useCompany();
  const manage = can('ops_manage');
  const logo = useSignedUrl('company-files', company?.logo_path);
  const isBoss = membership?.role === 'dirigeant';
  const { profile, session } = useAuth();
  const c = useColors();
  const uid = session?.user.id;
  const { data } = useLive(async () => {
    const dayEnd = new Date(); dayEnd.setHours(23, 59, 59, 999);
    const [tasks, handovers, reads, notifs, mreads, acks, orders] = await Promise.all([
      supabase.from('tasks').select('*').eq('company_id', company!.id).eq('assignee_id', uid!).neq('status', 'terminee').order('due_at', { nullsFirst: false }).limit(5),
      supabase.from('handovers').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }).limit(3),
      supabase.from('handover_reads').select('handover_id').eq('company_id', company!.id).eq('user_id', uid!),
      supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', uid!).is('read_at', null),
      supabase.from('mandatory_reads').select('item_id, item:library_items(title, version)').eq('company_id', company!.id),
      supabase.from('library_acks').select('item_id, version').eq('company_id', company!.id).eq('user_id', uid!),
      supabase.from('customer_orders').select('id', { count: 'exact', head: true }).eq('company_id', company!.id).in('status', ['a_preparer', 'prete']).lte('due_at', dayEnd.toISOString()),
    ]);
    const acked = new Map((acks.data ?? []).map((a) => [a.item_id as string, a.version as number]));
    const toRead = ((mreads.data ?? []) as unknown as { item_id: string; item: { title: string; version: number } | null }[])
      .filter((m) => m.item && (acked.get(m.item_id) ?? 0) < m.item.version);
    const read = new Set((reads.data ?? []).map((r) => r.handover_id));
    return { tasks: (tasks.data ?? []) as Task[], handovers: (handovers.data ?? []) as Handover[], read, unread: notifs.count ?? 0, toRead, ordersToday: orders.count ?? 0 };
  }, ['tasks', 'handovers', 'handover_reads', 'notifications', 'mandatory_reads', 'library_acks', 'customer_orders'], company?.id, [uid]);

  const { data: dash } = useLive(async () => {
    if (!manage) return null;
    const [leave, ot, stock, late] = await Promise.all([
      supabase.from('leave_requests').select('id', { count: 'exact', head: true }).eq('company_id', company!.id).eq('status', 'en_attente'),
      supabase.from('overtime_entries').select('id', { count: 'exact', head: true }).eq('company_id', company!.id).eq('status', 'a_valider'),
      supabase.from('stock_items').select('quantity, min_quantity').eq('company_id', company!.id),
      supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('company_id', company!.id).neq('status', 'terminee').lt('due_at', new Date().toISOString()),
    ]);
    return {
      validate: (leave.count ?? 0) + (ot.count ?? 0),
      low: (stock.data ?? []).filter((i) => Number(i.min_quantity) > 0 && Number(i.quantity) <= Number(i.min_quantity)).length,
      late: late.count ?? 0,
    };
  }, ['leave_requests', 'overtime_entries', 'stock_items', 'tasks'], company?.id, [manage]);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 48, marginBottom: 8 }}>
        <Pressable disabled={!isBoss} onPress={() => router.push('/admin/company')} accessibilityLabel="Entreprise"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          {logo ? (
            <Image source={{ uri: logo }} style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: c.border }} contentFit="cover" />
          ) : (
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: c.accentText, fontFamily: display, fontSize: 20 }}>{(company?.name ?? '?').slice(0, 1).toUpperCase()}</Text>
            </View>
          )}
          <Text style={{ fontSize: 15, fontWeight: '600', color: c.text, flexShrink: 1 }} numberOfLines={1}>{company?.name}</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <HeaderButton icon="search-outline" label="Rechercher" onPress={() => router.push('/search')} />
          <View>
            <HeaderButton icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} />
            {data?.unread ? <View style={{ position: 'absolute', right: 0, top: 0, width: 9, height: 9, borderRadius: 5, backgroundColor: c.gold }} /> : null}
          </View>
        </View>
      </View>
      <Title sub={company?.trades.map(tradeLabel).join(' · ') ?? ''}>Bonjour {profile?.first_name || ''}</Title>

      {manage && dash && data ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Tile n={data.ordersToday} label="Commandes du jour" icon="receipt-outline" color={c.gold} onPress={() => router.push('/orders')} />
          <Tile n={dash.validate} label="À valider" icon="hourglass-outline" color={dash.validate ? c.warning : c.muted} onPress={() => router.push(dash.validate ? '/rh/heures-sup' : '/rh/conges')} />
          <Tile n={dash.low} label="Stock bas" icon="cube-outline" color={dash.low ? c.danger : c.muted} onPress={() => router.push('/stock')} />
          <Tile n={dash.late} label="Tâches en retard" icon="alarm-outline" color={dash.late ? c.danger : c.muted} onPress={() => router.push('/(tabs)/tasks')} />
        </View>
      ) : null}
      {data?.toRead.length ? (
        <>
          <Label>À lire obligatoirement</Label>
          {data.toRead.map((m) => <Row key={m.item_id} icon="megaphone-outline" tint={c.gold} title={m.item!.title} subtitle="Lire puis confirmer « Lu et compris »" onPress={() => router.push(`/item/${m.item_id}`)} />)}
        </>
      ) : null}
      <Row icon="list-outline" title="Programme" subtitle="Ce qu'il y a à faire aujourd'hui et demain" onPress={() => router.push('/program')} />
      <Row icon="receipt-outline" title="Commandes clients" subtitle={data?.ordersToday ? `${data.ordersToday} à préparer aujourd'hui` : 'Commandes, livraisons, interventions'} onPress={() => router.push('/orders')} />
      <Row icon="cube-outline" title="Stock" subtitle="Quantités, à recommander, commandes" onPress={() => router.push('/stock')} />
      <Row icon="time-outline" title="Heures sup" subtitle="Noter mes heures supplémentaires" onPress={() => router.push('/rh/heures-sup')} />
      <Row icon="grid-outline" title="Opérations" subtitle="Températures, check-lists, DLC, planning, pointage, congés" onPress={() => router.push('/ops')} />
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

function Tile({ n, label, icon, color, onPress }: { n: number; label: string; icon: React.ComponentProps<typeof Ionicons>['name']; color: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label} : ${n}`}
      style={({ pressed }) => ({ flexBasis: '47%', flexGrow: 1, backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 14, gap: 6, opacity: pressed ? 0.7 : 1 })}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={{ fontSize: 26, fontWeight: '700', color: c.text, fontFamily: display }}>{n}</Text>
      <Text style={{ fontSize: 13, color: c.muted }}>{label}</Text>
    </Pressable>
  );
}
