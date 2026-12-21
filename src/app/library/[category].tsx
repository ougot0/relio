import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { ProductEmoji } from '../../components/EmojiPicker';
import { Button, Empty, HeaderButton, Input, Row, Screen } from '../../components/ui';
import { CUISSONS_CUISINE, CUISSONS_PATISSERIE, cuissonContent } from '../../lib/cuissons';
import { suggestIcon } from '../../lib/emoji';
import { errorMessage, supabase } from '../../lib/supabase';
import { tradesOf } from '../../trades';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import type { LibraryItem } from '../../types';

export default function CategoryScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const { company, can, memberName, categoryLabel } = useCompany();
  const [q, setQ] = useState('');
  const { data } = useLive(async () => {
    const { data } = await supabase.from('library_items').select('id, title, updated_at, updated_by, version, emoji:content->>emoji, fields:content->fields')
      .eq('company_id', company!.id).eq('category', category).order('title');
    return (data ?? []) as unknown as (LibraryItem & { emoji: string | null; fields: Record<string, string> | null })[];
  }, ['library_items'], company?.id, [category]);
  const list = (data ?? []).filter((i) => i.title.toLowerCase().includes(q.toLowerCase()));
  const isCuisson = category === 'cuissons';
  const [seeding, setSeeding] = useState(false);

  async function seed() {
    const trades = company?.trades ?? [];
    const sets = new Set(tradesOf(trades).flatMap((t) => t.cuissons ?? []));
    const refs = [...(sets.has('patisserie') ? CUISSONS_PATISSERIE : []), ...(sets.has('cuisine') ? CUISSONS_CUISINE : [])];
    const existing = new Set((data ?? []).map((i) => i.title.toLowerCase()));
    const rows = refs.filter((r) => !existing.has(r.title.toLowerCase()))
      .map((r) => ({ company_id: company!.id, category: 'cuissons', title: r.title, content: cuissonContent(r) }));
    if (!rows.length) return;
    setSeeding(true);
    const { error } = await supabase.from('library_items').insert(rows);
    setSeeding(false);
    if (error) Alert.alert('Erreur', errorMessage(error));
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: categoryLabel(category), headerRight: can('library_edit')
        ? () => <HeaderButton icon="add-circle-outline" label="Nouvelle fiche" onPress={() => router.push({ pathname: '/item/edit', params: { category } })} />
        : undefined }} />
      <Input placeholder="Filtrer" value={q} onChangeText={setQ} clearButtonMode="while-editing" />
      {isCuisson && can('library_edit') && (data ?? []).length === 0 ? (
        <Button icon="flame-outline" title="Ajouter les cuissons courantes" loading={seeding} onPress={seed} />
      ) : null}
      {list.length === 0 ? <Empty icon={isCuisson ? 'flame-outline' : 'document-outline'} text={isCuisson ? 'Aucune cuisson. Ajoutez les cuissons courantes ou créez les vôtres avec +.' : 'Aucune fiche dans cette catégorie.'} /> : list.map((i) => (
        <Row key={i.id} icon="document-text-outline" title={i.title}
          leading={i.emoji || suggestIcon(i.title) ? <ProductEmoji emoji={i.emoji} name={i.title} /> : undefined}
          subtitle={isCuisson && (i.fields?.['Température'] || i.fields?.['Durée']) ? [i.fields?.['Température'], i.fields?.['Durée']].filter(Boolean).join(' · ')
            : `${i.version > 1 ? 'Modifiée' : 'Créée'} par ${memberName(i.updated_by)} · ${new Date(i.updated_at).toLocaleDateString('fr-FR')}`}
          onPress={() => router.push(`/item/${i.id}`)} />
      ))}
    </Screen>
  );
}
