import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Modal, Platform, SafeAreaView, View } from 'react-native';
import { SignaturePad, SignatureView } from '../../components/SignaturePad';
import { Badge, Body, Button, Card, Empty, HeaderButton, Input, Label, Loading, Screen, Title } from '../../components/ui';
import { ORDER_STATUS, orderTitle, readySms, remaining, statusColor, type CustomerOrder, type OrderStatus } from '../../lib/orders';
import { fmtEuro } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

/** Détail d'une commande client : appeler/SMS, statut, signature à la livraison. */
export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { company, can, memberName } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const [signing, setSigning] = useState(false);
  const [signer, setSigner] = useState('');
  const { data: o, loading } = useLive(async () => {
    const { data } = await supabase.from('customer_orders').select('*').eq('id', id).maybeSingle();
    return data as CustomerOrder | null;
  }, ['customer_orders'], company?.id, [id]);

  if (loading) return <Loading />;
  if (!o) return <Screen><Empty icon="alert-circle-outline" text="Commande introuvable ou supprimée." /></Screen>;
  const order = o;
  const tel = order.client_phone.replace(/[^+\d]/g, '');
  const rest = remaining(order.total, order.deposit);
  const canDelete = can('ops_manage') || order.created_by === session?.user.id;

  async function update(patch: Partial<CustomerOrder>) {
    const { error } = await supabase.from('customer_orders').update(patch).eq('id', order.id);
    if (error) Alert.alert('Erreur', errorMessage(error));
  }
  function setStatus(s: OrderStatus) {
    update({ status: s });
    if (s === 'prete' && tel) {
      Alert.alert('Prévenir le client ?', 'Envoyer un SMS pour dire que c\u2019est prêt.', [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Envoyer le SMS', onPress: () => Linking.openURL(`sms:${tel}${Platform.OS === 'ios' ? '&' : '?'}body=${encodeURIComponent(readySms(company!.name, order))}`) },
      ]);
    }
  }
  function remove() {
    Alert.alert('Supprimer la commande ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('customer_orders').delete().eq('id', order.id);
        if (error) Alert.alert('Erreur', errorMessage(error)); else router.back();
      } },
    ]);
  }
  async function signed(path: string) {
    setSigning(false);
    await update({ signature: path, signed_by: signer.trim() || order.client_name || 'Client', status: 'livree' });
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', headerRight: () => (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <HeaderButton icon="create-outline" label="Modifier" onPress={() => router.push({ pathname: '/orders/edit', params: { id: order.id } })} />
          {canDelete ? <HeaderButton icon="trash-outline" label="Supprimer" onPress={remove} /> : null}
        </View>
      ) }} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Title sub={new Date(order.due_at).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}>{orderTitle(order)}</Title>
        </View>
        <Badge label={ORDER_STATUS[order.status]} color={statusColor(c, order.status)} />
      </View>

      {tel || order.address ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {tel ? <View style={{ flex: 1 }}><Button variant="secondary" icon="call-outline" title="Appeler" onPress={() => Linking.openURL(`tel:${tel}`)} /></View> : null}
          {tel ? <View style={{ flex: 1 }}><Button variant="secondary" icon="chatbubble-outline" title="SMS" onPress={() => Linking.openURL(`sms:${tel}`)} /></View> : null}
          {order.address ? <View style={{ flex: 1 }}><Button variant="secondary" icon="navigate-outline" title="Itinéraire" onPress={() => Linking.openURL(Platform.OS === 'ios' ? `maps://?daddr=${encodeURIComponent(order.address)}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(order.address)}`)} /></View> : null}
        </View>
      ) : null}

      {order.description || order.servings ? (
        <Card style={{ gap: 6 }}>
          {order.description && orderTitle(order) !== order.description.trim() ? <Body style={{ fontSize: 17 }}>{order.description}</Body> : null}
          {order.servings ? <Body muted>{order.servings}</Body> : null}
        </Card>
      ) : null}
      {order.lines.length || order.total != null ? <Card style={{ gap: 6 }}>
        {order.lines.length ? order.lines.map((l, i) => (
          <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Body style={{ flex: 1 }}>{l.qty} × {l.label}</Body>
            {l.price != null ? <Body muted>{fmtEuro(l.qty * l.price)}</Body> : null}
          </View>
        )) : null}
        {order.total != null ? (
          <View style={{ borderTopWidth: order.lines.length ? 1 : 0, borderTopColor: c.border, paddingTop: order.lines.length ? 6 : 0, gap: 2 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body style={{ fontWeight: '700' }}>Total</Body><Body style={{ fontWeight: '700' }}>{fmtEuro(order.total)}</Body></View>
            {order.deposit ? <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body muted>Acompte versé</Body><Body muted>− {fmtEuro(order.deposit)}</Body></View> : null}
            {rest != null && order.deposit ? <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body style={{ fontWeight: '600' }}>Reste à payer</Body><Body style={{ fontWeight: '600' }}>{fmtEuro(rest)}</Body></View> : null}
          </View>
        ) : null}
      </Card> : null}
      {order.note ? <Card><Body>{order.note}</Body></Card> : null}
      {order.address ? <Body muted>Adresse : {order.address}</Body> : null}
      <Body muted>{order.assigned_to ? `Pris en charge par ${memberName(order.assigned_to)}` : 'Personne n\u2019est encore assigné'} · créée par {memberName(order.created_by)}</Body>

      <Label>Avancement</Label>
      {order.status === 'a_preparer' ? <Button icon="checkmark" title="Marquer comme prête" onPress={() => setStatus('prete')} /> : null}
      {order.status === 'a_preparer' || order.status === 'prete' ? (
        <>
          <Button icon="create-outline" title="Faire signer le client" onPress={() => { setSigner(order.client_name); setSigning(true); }} />
          <Button variant="secondary" icon="bag-check-outline" title="Livrée / retirée sans signature" onPress={() => setStatus('livree')} />
          <Button variant="ghost" title="Annuler la commande" onPress={() => setStatus('annulee')} />
        </>
      ) : <Button variant="secondary" title="Remettre à préparer" onPress={() => update({ status: 'a_preparer', signature: null, signed_by: '' })} />}

      {order.signature ? (
        <>
          <Label>Signature</Label>
          <SignatureView path={order.signature} />
          <Body muted style={{ fontSize: 13 }}>Signé par {order.signed_by}{order.signed_at ? ` le ${new Date(order.signed_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}` : ''}</Body>
        </>
      ) : null}

      <Modal visible={signing} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSigning(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <View style={{ padding: 20, gap: 12 }}>
            <Title sub="Le client signe avec le doigt dans le cadre.">Signature</Title>
            <Input label="Nom du signataire" value={signer} onChangeText={setSigner} />
            <SignaturePad onDone={signed} onCancel={() => setSigning(false)} />
          </View>
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}
