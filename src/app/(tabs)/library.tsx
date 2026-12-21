import { router, Stack } from 'expo-router';
import { showActionSheet } from '../../lib/dialog';
import { Alert } from 'react-native';
import { Button, HeaderButton, Label, Row, Screen } from '../../components/ui';
import type { IconName } from '../../components/ui';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';

export default function Library() {
  const { company, categories, customCategories, can, refresh } = useCompany();
  const { data } = useLive(async () => {
    const { data } = await supabase.from('library_items').select('category').eq('company_id', company!.id);
    const counts: Record<string, number> = {};
    for (const r of data ?? []) counts[r.category] = (counts[r.category] ?? 0) + 1;
    return counts;
  }, ['library_items'], company?.id);

  function addCategory() {
    Alert.prompt('Nouvelle catégorie', 'Ex. Viennoiseries, Hygiène, Fournisseurs…', async (label) => {
      if (!label?.trim()) return;
      const { error } = await supabase.from('library_categories').insert({ company_id: company!.id, label: label.trim() });
      if (error) Alert.alert('Erreur', errorMessage(error)); else refresh();
    });
  }

  function manage(id: string, label: string) {
    showActionSheet(
      { title: label, options: ['Renommer', 'Supprimer', 'Annuler'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
      (i) => {
        if (i === 0) Alert.prompt('Renommer', undefined, async (v) => {
          if (!v?.trim()) return;
          const { error } = await supabase.from('library_categories').update({ label: v.trim() }).eq('id', id);
          if (error) Alert.alert('Erreur', errorMessage(error)); else refresh();
        }, 'plain-text', label);
        if (i === 1) {
          if (data?.[`c_${id}`]) return Alert.alert('Catégorie non vide', 'Déplacez ou supprimez d\'abord ses fiches.');
          supabase.from('library_categories').delete().eq('id', id).then(({ error }) => {
            if (error) Alert.alert('Erreur', errorMessage(error)); else refresh();
          });
        }
      });
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerRight: () => <HeaderButton icon="search-outline" label="Rechercher" onPress={() => router.push('/search')} /> }} />
      <Label>Catégories</Label>
      {categories.map((cat) => (
        <Row key={cat.key} icon={cat.icon as IconName} title={cat.label} subtitle={`${data?.[cat.key] ?? 0} fiche(s)`}
          onPress={() => router.push({ pathname: '/library/[category]', params: { category: cat.key } })} />
      ))}
      {can('library_edit') ? <Button variant="secondary" icon="add" title="Nouvelle catégorie" onPress={addCategory} /> : null}
      {can('library_edit') && customCategories.length ? (
        <>
          <Label>Gérer mes catégories</Label>
          {customCategories.map((x) => (
            <Row key={x.id} icon="create-outline" title={x.label} onPress={() => manage(x.id, x.label)} />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
