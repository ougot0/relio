import { router, Stack } from 'expo-router';
import { HeaderButton, Label, Row, Screen } from '../../components/ui';
import type { IconName } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';

export default function Library() {
  const { company, categories } = useCompany();
  const { data } = useLive(async () => {
    const { data } = await supabase.from('library_items').select('category').eq('company_id', company!.id);
    const counts: Record<string, number> = {};
    for (const r of data ?? []) counts[r.category] = (counts[r.category] ?? 0) + 1;
    return counts;
  }, ['library_items'], company?.id);

  return (
    <Screen>
      <Stack.Screen options={{ headerRight: () => <HeaderButton icon="search-outline" label="Rechercher" onPress={() => router.push('/search')} /> }} />
      <Label>Catégories</Label>
      {categories.map((cat) => (
        <Row key={cat.key} icon={cat.icon as IconName} title={cat.label}
          subtitle={`${data?.[cat.key] ?? 0} fiche(s)`}
          onPress={() => router.push({ pathname: '/library/[category]', params: { category: cat.key } })} />
      ))}
    </Screen>
  );
}
