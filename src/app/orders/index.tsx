import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Badge, Body, Button, Card, Chip, Empty, HeaderButton, Input, Label, Screen } from '../../components/ui';
import { ORDER_STATUS, dayLabel, orderSummary, orderTitle, statusColor, type CustomerOrder } from '../../lib/orders';
import { fmtEuro } from '../../lib/stock';
import { supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

type Filter = 'avenir' | 'terminees';

/** Commandes clients : gâteaux sur commande, traiteur, interventions… regroupées par jour. */
export default function Orders() {
  const { company, memberName } = useCompany();
  const c = useColors();
  const [filter, setFilter] = useState<Filter>('avenir');
  const [q, setQ] = useState('');

  const { data } = useLive(async () => {
    const since = new Date(); since.setDate(since.getDate() - 60);
    const { data } = await supabase.from('customer_orders').select('*').eq('company_id', company!.id)
      .gte('due_at', since.toISOString()).order('due_at').limit(500);
    return (data ?? []) as CustomerOrder[];
  }, ['customer_orders'], company?.id);

  const open = (o: CustomerOrder) => o.status === 'a_preparer' || o.status === 'prete';
  const list = (data ?? [])
    .filter((o) => (filter === 'avenir' ? open(o) : !open(o)))
    .filter((o) => !q || `${o.client_name} ${o.description} ${o.lines.map((l) => l.label).join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  if (filter === 'terminees') list.reverse();
  const groups: { day: string; items: CustomerOrder[] }[] = [];
  for (const o of list) {
    const d = dayLabel(o.due_at);
    const g = groups.find((x) => x.day === d);
    if (g) g.items.push(o); else groups.push({ day: d, items: [o] });
  }
  const today = (data ?? []).filter((o) => open(o) && dayLabel(o.due_at) === "Aujourd'hui").length;
  const late = (data ?? []).filter((o) => open(o) && dayLabel(o.due_at) === 'En retard').length;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Commandes clients', headerRight: () => <HeaderButton icon="add" label="Nouvelle commande" onPress={() => router.push('/orders/edit')} /> }} />
      <Card style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <View style={{ alignItems: 'center' }}><Body style={{ fontSize: 24, fontWeight: '700' }}>{today}</Body><Body muted style={{ fontSize: 13 }}>Aujourd'hui</Body></View>
        <View style={{ alignItems: 'center' }}><Body style={{ fontSize: 24, fontWeight: '700' }}>{(data ?? []).filter(open).length}</Body><Body muted style={{ fontSize: 13 }}>À venir</Body></View>
        <View style={{ alignItems: 'center' }}><Body style={{ fontSize: 24, fontWeight: '700', color: late ? c.danger : c.text }}>{late}</Body><Body muted style={{ fontSize: 13 }}>En retard</Body></View>
      </Card>
      <Button icon="add" title="Ajouter une commande" onPress={() => router.push('/orders/edit')} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="À venir" active={filter === 'avenir'} onPress={() => setFilter('avenir')} />
        <Chip label="Terminées" active={filter === 'terminees'} onPress={() => setFilter('terminees')} />
      </View>
      <Input placeholder="Rechercher un client, un produit…" value={q} onChangeText={setQ} />
      {!groups.length ? <Empty icon="receipt-outline" text={filter === 'avenir' ? 'Aucune commande à venir.' : 'Aucune commande terminée.'} /> : groups.map((g) => (
        <View key={g.day} style={{ gap: 8 }}>
          <Label>{g.day}</Label>
          {g.items.map((o) => (
            <Card key={o.id} onPress={() => router.push(`/orders/${o.id}`)} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Body style={{ fontWeight: '600', fontSize: 16, flex: 1 }} >{new Date(o.due_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · {orderTitle(o)}</Body>
                <Badge label={ORDER_STATUS[o.status]} color={statusColor(c, o.status)} />
              </View>
              {orderSummary(o) ? <Body muted>{orderSummary(o)}</Body> : null}
              {o.total != null || o.deposit || o.assigned_to ? <Body muted style={{ fontSize: 13 }}>
                {[o.total != null ? fmtEuro(o.total) : '', o.deposit ? `acompte ${fmtEuro(o.deposit)}` : '', o.assigned_to ? memberName(o.assigned_to) : ''].filter(Boolean).join(' · ')}
              </Body> : null}
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}

