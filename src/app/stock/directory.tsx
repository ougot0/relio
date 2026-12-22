import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { SupplierLogo } from '../../components/SupplierLogo';
import { Body, Button, Card, Chip, Empty, Input, Screen } from '../../components/ui';
import type { Supplier } from '../../lib/stock';
import { SUPPLIER_CATALOG, TAG_LABELS, catalogUrl, suppliersFor, type CatalogSupplier, type SupplierTag } from '../../lib/supplierCatalog';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Annuaire : fournisseurs adaptés aux métiers de l'entreprise, ajout en un geste. */
export default function Directory() {
  const { company, can } = useCompany();
  const manage = can('ops_manage');
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const [tag, setTag] = useState<SupplierTag | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const { data: mine } = useLive(async () => {
    const { data } = await supabase.from('suppliers').select('id, catalog_key').eq('company_id', company!.id);
    return (data ?? []) as Pick<Supplier, 'id' | 'catalog_key'>[];
  }, ['suppliers'], company?.id);
  const added = new Set((mine ?? []).map((s) => s.catalog_key).filter(Boolean));

  const list = useMemo(() => {
    let base = all || tag ? [...SUPPLIER_CATALOG].sort((a, b) => a.name.localeCompare(b.name, 'fr')) : suppliersFor(company?.trades ?? []);
    if (tag) base = base.filter((s) => s.tags?.includes(tag));
    const n = norm(q.trim());
    return n ? base.filter((s) => norm(`${s.name} ${s.about} ${s.domain}`).includes(n)) : base;
  }, [all, tag, q, company?.trades]);

  async function add(s: CatalogSupplier) {
    setBusy(s.key);
    const { error } = await supabase.from('suppliers').insert({ company_id: company!.id, name: s.name, website: catalogUrl(s), catalog_key: s.key });
    setBusy(null);
    if (error) Alert.alert('Erreur', errorMessage(error));
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Annuaire des fournisseurs' }} />
      <Input placeholder="Rechercher : Metro, chocolat, plomberie…" value={q} onChangeText={setQ} autoCorrect={false} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Pour mes métiers" active={!all && !tag} onPress={() => { setAll(false); setTag(null); }} />
        <Chip label={`Tous (${SUPPLIER_CATALOG.length})`} active={all && !tag} onPress={() => { setAll(true); setTag(null); }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(TAG_LABELS) as SupplierTag[]).map((t) => (
          <Chip key={t} label={TAG_LABELS[t]} active={tag === t} onPress={() => setTag(tag === t ? null : t)} />
        ))}
      </View>
      <Body muted style={{ fontSize: 13 }}>
        Ajoutez vos fournisseurs, puis choisissez-en un pour chaque produit. « Commander » copie votre liste et ouvre l'app du fournisseur si elle est installée, sinon son site.
      </Body>
      {!list.length ? <Empty icon="search-outline" text="Aucun fournisseur trouvé. Vous pouvez en ajouter un à la main." /> : list.map((s) => (
        <Card key={s.key} onPress={() => Linking.openURL(catalogUrl(s))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <SupplierLogo name={s.name} site={s.domain} size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <Body style={{ fontWeight: '600', fontSize: 16 }}>{s.name}</Body>
            <Body muted style={{ fontSize: 13 }}>{s.about}{s.tags?.length ? ` · ${s.tags.map((t) => TAG_LABELS[t]).join(', ')}` : ''}</Body>
          </View>
          {manage ? (added.has(s.key)
            ? <Body muted style={{ fontSize: 13 }}>Ajouté ✓</Body>
            : <View style={{ width: 96 }}><Button title="Ajouter" variant="ghost" loading={busy === s.key} onPress={() => add(s)} /></View>) : null}
        </Card>
      ))}
    </Screen>
  );
}
