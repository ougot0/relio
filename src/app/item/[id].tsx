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
import { useCompany } from '../../providers/CompanyProvider';
import type { LibraryItem } from '../../types';
import type { StockItem } from '../../lib/stock';
import { useColors } from '../../theme';

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { company, can, memberName, categoryLabel } = useCompany();
  const { data: item, loading } = useLive(async () => {
    const { data } = await supabase.from('library_items').select('*').eq('id', id).maybeSingle();
    return data as LibraryItem | null;
  }, ['library_items'], company?.id, [id]);

  const { data: stock } = useLive(async () => {
    const { data } = await supabase.from('stock_items').select('name, unit, price').eq('company_id', company!.id).not('price', 'is', null);
    return (data ?? []) as Pick<StockItem, 'name' | 'unit' | 'price'>[];
  }, ['stock_items'], company?.id);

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
      <ItemView content={item.content} stock={stock ?? undefined} />
    </Screen>
  );
}
