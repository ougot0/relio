import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, View } from 'react-native';
import { ItemView } from '../../components/ItemView';
import { Body, Empty, HeaderButton, Loading, Screen, Title } from '../../components/ui';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { categoryLabel } from '../../trades';
import type { LibraryItem } from '../../types';

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { company, can, memberName } = useCompany();
  const { data: item, loading } = useLive(async () => {
    const { data } = await supabase.from('library_items').select('*').eq('id', id).maybeSingle();
    return data as LibraryItem | null;
  }, ['library_items'], company?.id, [id]);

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

  return (
    <Screen>
      <Stack.Screen options={{ title: '', headerRight: () => (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <HeaderButton icon="time-outline" label="Historique" onPress={() => router.push({ pathname: '/item/history', params: { id: item.id } })} />
          {can('library_edit') ? <HeaderButton icon="create-outline" label="Modifier" onPress={() => router.push({ pathname: '/item/edit', params: { id: item.id } })} /> : null}
          {can('library_restore') ? <HeaderButton icon="trash-outline" label="Supprimer" onPress={remove} /> : null}
        </View>
      ) }} />
      <Title sub={categoryLabel(item.category)}>{item.title}</Title>
      <Body muted style={{ fontSize: 13 }}>
        Version {item.version} · modifiée par {memberName(item.updated_by)} le {new Date(item.updated_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}
      </Body>
      <ItemView content={item.content} />
    </Screen>
  );
}
