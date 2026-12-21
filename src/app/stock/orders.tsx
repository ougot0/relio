import { Stack } from 'expo-router';
import { shareMessage } from '../../lib/share';
import { showActionSheet } from '../../lib/dialog';
import { Alert } from 'react-native';
import { Badge, Body, Card, Empty, Screen } from '../../components/ui';
import { fmtEuro, fmtNum, orderText, type PurchaseOrder, type Supplier } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

const STATUS = { envoyee: 'Envoyée', recue: 'Reçue', annulee: 'Annulée' } as const;

/** Bons de commande : suivi et réception (ajoute au stock). */
export default function Orders() {
  const { company, can, memberName } = useCompany();
  const c = useColors();
  const { data } = useLive(async () => {
    const [o, s] = await Promise.all([
      supabase.from('purchase_orders').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('suppliers').select('id, name, contact').eq('company_id', company!.id),
    ]);
    return { orders: (o.data ?? []) as PurchaseOrder[], suppliers: (s.data ?? []) as Pick<Supplier, 'id' | 'name' | 'contact'>[] };
  }, ['purchase_orders', 'suppliers'], company?.id);
  const sup = (id: string | null) => data?.suppliers.find((s) => s.id === id);

  function act(o: PurchaseOrder) {
    const s = sup(o.supplier_id);
    const opts: { label: string; run: () => void }[] = [
      { label: 'Partager le bon', run: () => shareMessage(orderText(company!.name, s?.contact || s?.name || '', o.lines)) },
    ];
    if (o.status === 'envoyee' && can('ops_manage')) {
      opts.unshift({ label: 'Marquer reçue (ajoute au stock)', run: async () => {
        const { error } = await supabase.rpc('receive_purchase_order', { oid: o.id });
        if (error) Alert.alert('Erreur', errorMessage(error)); else Alert.alert('Commande reçue', 'Le stock a été mis à jour.');
      } });
      opts.push({ label: 'Annuler la commande', run: async () => {
        const { error } = await supabase.from('purchase_orders').update({ status: 'annulee' }).eq('id', o.id);
        if (error) Alert.alert('Erreur', errorMessage(error));
      } });
    }
    showActionSheet({ title: s?.name ?? 'Commande', options: [...opts.map((x) => x.label), 'Fermer'], cancelButtonIndex: opts.length }, (i) => opts[i]?.run());
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Bons de commande' }} />
      {!data?.orders.length ? <Empty icon="receipt-outline" text="Aucune commande. Créez-en depuis la liste de commande du stock." /> : data.orders.map((o) => {
        const total = o.lines.reduce((t, l) => t + (l.price ?? 0) * l.qty, 0);
        return (
          <Card key={o.id} onPress={() => act(o)} style={{ gap: 4 }}>
            <Body style={{ fontWeight: '600', fontSize: 16 }}>{sup(o.supplier_id)?.name ?? 'Sans fournisseur'}</Body>
            <Body muted style={{ fontSize: 13 }}>
              {new Date(o.created_at).toLocaleDateString('fr-FR', { dateStyle: 'medium' })} · {memberName(o.created_by)} · {o.lines.length} produit(s){total > 0 ? ` · ${fmtEuro(total)}` : ''}
            </Body>
            <Body style={{ fontSize: 13 }}>{o.lines.map((l) => `${l.name} ${fmtNum(l.qty)} ${l.unit}`).join(', ')}</Body>
            <Badge label={STATUS[o.status]} color={o.status === 'recue' ? c.success : o.status === 'annulee' ? c.muted : c.warning} />
          </Card>
        );
      })}
    </Screen>
  );
}
