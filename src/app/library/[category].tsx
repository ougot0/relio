import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ProductEmoji } from '../../components/EmojiPicker';
import { Empty, HeaderButton, Input, Row, Screen } from '../../components/ui';
import { suggestIcon } from '../../lib/emoji';
import { supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import type { LibraryItem } from '../../types';

export default function CategoryScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const { company, can, memberName, categoryLabel } = useCompany();
  const [q, setQ] = useState('');
  const { data } = useLive(async () => {
    const { data } = await supabase.from('library_items').select('id, title, updated_at, updated_by, version, emoji:content->>emoji')
      .eq('company_id', company!.id).eq('category', category).order('title');
    return (data ?? []) as (LibraryItem & { emoji: string | null })[];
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
          leading={i.emoji || suggestIcon(i.title) ? <ProductEmoji emoji={i.emoji} name={i.title} /> : undefined}
          subtitle={`${i.version > 1 ? 'Modifiée' : 'Créée'} par ${memberName(i.updated_by)} · ${new Date(i.updated_at).toLocaleDateString('fr-FR')}`}
          onPress={() => router.push(`/item/${i.id}`)} />
      ))}
    </Screen>
  );
}
