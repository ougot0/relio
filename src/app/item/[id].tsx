import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { shareItemPdf } from '../../lib/pdf';
import { ItemView } from '../../components/ItemView';
import { Ionicons } from '@expo/vector-icons';
import { ProductEmoji } from '../../components/EmojiPicker';
import { Body, Button, Card, Empty, HeaderButton, Loading, Screen, Title } from '../../components/ui';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import type { LibraryItem } from '../../types';
import type { StockItem } from '../../lib/stock';
import { useColors } from '../../theme';

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { company, can, memberName, categoryLabel, members } = useCompany();
  const { session } = useAuth();
  const uid = session?.user.id;
  const { data: item, loading } = useLive(async () => {
    const { data } = await supabase.from('library_items').select('*').eq('id', id).maybeSingle();
    return data as LibraryItem | null;
  }, ['library_items'], company?.id, [id]);

  const { data: stock } = useLive(async () => {
    const { data } = await supabase.from('stock_items').select('name, unit, price').eq('company_id', company!.id).not('price', 'is', null);
    return (data ?? []) as Pick<StockItem, 'name' | 'unit' | 'price'>[];
  }, ['stock_items'], company?.id);

  const { data: reads } = useLive(async () => {
    const [m, acks] = await Promise.all([
      supabase.from('mandatory_reads').select('item_id').eq('item_id', id).maybeSingle(),
      supabase.from('library_acks').select('user_id, version, acked_at').eq('item_id', id),
    ]);
    return { mandatory: !!m.data, acks: (acks.data ?? []) as { user_id: string; version: number; acked_at: string }[] };
  }, ['mandatory_reads', 'library_acks'], company?.id, [id]);

  const [pdfBusy, setPdfBusy] = useState(false);
  const c = useColors();
  if (loading) return <Loading />;
  if (!item) return <Screen><Empty icon="alert-circle-outline" text="Fiche introuvable ou supprimée." /></Screen>;

  function remove() {
    Alert.alert('Supprimer la fiche ?', 'Son historique sera aussi supprimé.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('library_items').delete().eq('id', item!.id);
        if (error) Alert.alert('Erreur', errorMessage(error)); else router.back();
      } },
    ]);
  }

  const manageReads = can('ops_manage');
  const upToDate = (u: string) => (reads?.acks ?? []).some((a) => a.user_id === u && a.version >= item!.version);
  const readers = members.filter((m) => upToDate(m.user_id));
  const missing = members.filter((m) => !upToDate(m.user_id));

  async function ack() {
    const { error } = await supabase.from('library_acks').upsert({ item_id: item!.id, user_id: uid }, { onConflict: 'item_id,user_id' });
    if (error) Alert.alert('Erreur', errorMessage(error));
  }
  function toggleMandatory() {
    if (reads?.mandatory) {
      Alert.alert('Ne plus exiger la lecture ?', undefined, [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', onPress: async () => { const { error } = await supabase.from('mandatory_reads').delete().eq('item_id', item!.id); if (error) Alert.alert('Erreur', errorMessage(error)); } },
      ]);
    } else {
      Alert.alert('Lecture obligatoire', 'Toute l\u2019équipe sera notifiée et devra confirmer « Lu et compris ». Vous verrez qui l\u2019a fait.', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Rendre obligatoire', onPress: async () => { const { error } = await supabase.from('mandatory_reads').insert({ item_id: item!.id }); if (error) Alert.alert('Erreur', errorMessage(error)); } },
      ]);
    }
  }

  async function pdf() {
    setPdfBusy(true);
    try { await shareItemPdf(item!, company!, categoryLabel(item!.category)); }
    catch (e) { Alert.alert('PDF', errorMessage(e)); }
    finally { setPdfBusy(false); }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', headerRight: () => (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {manageReads ? <HeaderButton icon={reads?.mandatory ? 'megaphone' : 'megaphone-outline'} label="Lecture obligatoire" onPress={toggleMandatory} /> : null}
          <HeaderButton icon="time-outline" label="Historique" onPress={() => router.push({ pathname: '/item/history', params: { id: item.id } })} />
          {can('library_restore') ? <HeaderButton icon="trash-outline" label="Supprimer" onPress={remove} /> : null}
        </View>
      ) }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <ProductEmoji emoji={item.content.emoji} name={item.title} size={56} />
        <View style={{ flex: 1 }}><Title sub={categoryLabel(item.category)}>{item.title}</Title></View>
      </View>
      <Card onPress={() => router.push({ pathname: '/item/history', params: { id: item.id } })}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }}>
        <Ionicons name={item.version > 1 ? 'create-outline' : 'sparkles-outline'} size={18} color={c.gold} />
        <View style={{ flex: 1 }}>
          <Body style={{ fontSize: 14, fontWeight: '600' }}>
            {item.version > 1 ? `Modifiée par ${memberName(item.updated_by)}` : `Créée par ${memberName(item.created_by)}`}
          </Body>
          <Body muted style={{ fontSize: 13 }}>
            {new Date(item.updated_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })} · version {item.version} · voir l'historique
          </Body>
        </View>
        <Ionicons name="chevron-forward" size={16} color={c.muted} />
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {can('library_edit') ? (
          <View style={{ flex: 1 }}><Button icon="create-outline" title="Modifier" onPress={() => router.push({ pathname: '/item/edit', params: { id: item.id } })} /></View>
        ) : null}
        <View style={{ flex: 1 }}><Button variant="secondary" icon="document-outline" title="PDF" onPress={pdf} loading={pdfBusy} /></View>
      </View>
      {reads?.mandatory && uid && !upToDate(uid) ? (
        <Card style={{ gap: 8, borderColor: c.gold, borderWidth: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="megaphone-outline" size={18} color={c.gold} />
            <Body style={{ fontWeight: '600', flex: 1 }}>{(reads.acks.some((a) => a.user_id === uid)) ? 'Fiche modifiée : relisez-la et confirmez' : 'Lecture obligatoire'}</Body>
          </View>
          <Body muted style={{ fontSize: 13 }}>Lisez la fiche jusqu'au bout, puis confirmez.</Body>
        </Card>
      ) : null}
      {reads?.mandatory && manageReads ? (
        <Card style={{ gap: 6 }}>
          <Body style={{ fontWeight: '600' }}>Lu et compris : {readers.length}/{members.length}</Body>
          {missing.length ? <Body muted style={{ fontSize: 13 }}>Pas encore : {missing.map((m) => memberName(m.user_id)).join(', ')}</Body> : <Body muted style={{ fontSize: 13 }}>Toute l'équipe a confirmé.</Body>}
        </Card>
      ) : null}
      <ItemView content={item.content} stock={stock ?? undefined} />
      {reads?.mandatory && uid && !upToDate(uid) ? <Button icon="checkmark-done" title="J'ai lu et compris" onPress={ack} /> : null}
      {reads?.mandatory && uid && upToDate(uid) ? <Body muted style={{ textAlign: 'center', fontSize: 13 }}>✓ Vous avez confirmé la lecture de cette version.</Body> : null}
    </Screen>
  );
}
