import { router, Stack } from 'expo-router';
import { Label, Row, Screen } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { dlcState, periodStart, type Checklist, type ChecklistCheck } from '../../lib/ops';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

/** Hub Opérations : contrôles du jour, check-lists, DLC, planning. */
export default function Ops() {
  const { company } = useCompany();
  const c = useColors();
  const food = company?.trades.some((t) => t === 'patissier' || t === 'cuisinier') ?? false;
  const { data } = useLive(async () => {
    const since = new Date(); since.setHours(0, 0, 0, 0);
    const [eq, logs, cl, checks, prod] = await Promise.all([
      supabase.from('equipments').select('id').eq('company_id', company!.id),
      supabase.from('temperature_logs').select('equipment_id, ok').eq('company_id', company!.id).gte('created_at', since.toISOString()),
      supabase.from('checklists').select('id, frequency, items').eq('company_id', company!.id),
      supabase.from('checklist_checks').select('checklist_id, period, item').eq('company_id', company!.id).gte('period', periodStart('mensuelle')),
      supabase.from('products').select('dlc').eq('company_id', company!.id).eq('status', 'en_cours'),
    ]);
    const lists = (cl.data ?? []) as Pick<Checklist, 'id' | 'frequency' | 'items'>[];
    const done = lists.filter((l) => {
      const p = periodStart(l.frequency);
      return ((checks.data ?? []) as Pick<ChecklistCheck, 'checklist_id' | 'period' | 'item'>[])
        .filter((x) => x.checklist_id === l.id && x.period === p).length >= l.items.length;
    }).length;
    const measured = new Set((logs.data ?? []).map((l) => l.equipment_id)).size;
    return {
      eq: eq.data?.length ?? 0, measured, alerts: (logs.data ?? []).filter((l) => !l.ok).length,
      lists: lists.length, done,
      expired: (prod.data ?? []).filter((p) => dlcState(p.dlc) === 'depassee').length,
      soon: (prod.data ?? []).filter((p) => dlcState(p.dlc) === 'bientot').length,
    };
  }, ['temperature_logs', 'checklist_checks', 'products', 'equipments', 'checklists'], company?.id);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Opérations' }} />
      <Label>Aujourd'hui</Label>
      {food ? (
        <Row icon="thermometer-outline" title="Relevés de température"
          tint={data?.alerts ? c.danger : undefined}
          subtitle={data ? (data.eq ? `${data.measured}/${data.eq} équipements relevés aujourd'hui${data.alerts ? ` · ${data.alerts} alerte(s)` : ''}` : 'Ajoutez vos frigos, congélateurs…') : ' '}
          onPress={() => router.push('/ops/temperatures')} />
      ) : null}
      <Row icon="checkbox-outline" title="Check-lists"
        subtitle={data ? (data.lists ? `${data.done}/${data.lists} terminée(s) pour la période` : 'Ouverture, fermeture, nettoyage, sécurité…') : ' '}
        onPress={() => router.push('/ops/checklists')} />
      {food ? (
        <Row icon="pricetag-outline" title="Traçabilité et DLC"
          tint={data?.expired ? c.danger : data?.soon ? c.warning : undefined}
          subtitle={data ? `${data.expired} dépassée(s) · ${data.soon} à consommer vite` : ' '}
          onPress={() => router.push('/ops/dlc')} />
      ) : null}
      <Row icon="calendar-outline" title="Planning de l'équipe" subtitle="Créneaux, et synchronisation avec votre calendrier"
        onPress={() => router.push('/ops/planning')} />
      <Label>Clients</Label>
      <Row icon="receipt-outline" title="Commandes clients" subtitle="Commandes, livraisons, interventions, signature" onPress={() => router.push('/orders')} />
      <Label>Stock</Label>
      <Row icon="cube-outline" title="Stock et commandes" subtitle="Produits, quantités, à recommander, fournisseurs" onPress={() => router.push('/stock')} />
      <Label>Équipe</Label>
      <Row icon="finger-print-outline" title="Pointage" subtitle="Arrivée, départ, heures de la semaine" onPress={() => router.push('/rh/pointage')} />
      <Row icon="airplane-outline" title="Congés et absences" subtitle="Demandes et validation" onPress={() => router.push('/rh/conges')} />
      <Row icon="time-outline" title="Heures sup" subtitle="Noter ses heures, récap mensuel" onPress={() => router.push('/rh/heures-sup')} />
    </Screen>
  );
}
