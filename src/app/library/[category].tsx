import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Empty, HeaderButton, Input, Row, Screen } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { categoryLabel } from '../../trades';
import type { LibraryItem } from '../../types';

export default function CategoryScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const { company, can, memberName } = useCompany();
  const [q, setQ] = useState('');
  const { data } = useLive(async () => {
    const { data } = await supabase.from('library_items').select('id, title, updated_at, updated_by, version')
      .eq('company_id', company!.id).eq('category', category).order('title');
    return (data ?? []) as LibraryItem[];
  }, ['library_items'], company?.id, [category]);
  const list = (data ?? []).filter((i) => i.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <Screen>
      <Stack.Screen options={{ title: categoryLabel(category), headerRight: can('library_edit')
        ? () => <HeaderButton icon="add-circle-outline" label="Nouvelle fiche" onPress={() => router.push({ pathname: '/item/edit', params: { category } })} />
        : undefined }} />
      <Input placeholder="Filtrer" value={q} onChangeText={setQ} clearButtonMode="while-editing" />
      {list.length === 0 ? <Empty icon="document-outline" text="Aucune fiche dans cette catégorie." /> : list.map((i) => (
        <Row key={i.id} icon="document-text-outline" title={i.title}
          subtitle={`v${i.version} · ${memberName(i.updated_by)} · ${new Date(i.updated_at).toLocaleDateString('fr-FR')}`}
          onPress={() => router.push(`/item/${i.id}`)} />
      ))}
    </Screen>
  );
}
