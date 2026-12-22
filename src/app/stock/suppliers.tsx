import { router, Stack } from 'expo-router';
import { showActionSheet } from '../../lib/dialog';
import { useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { SupplierLogo } from '../../components/SupplierLogo';
import { Body, Button, Card, Empty, Input, Screen } from '../../components/ui';
import { safeWebsite } from '../../lib/supplierCatalog';
import type { Supplier } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';

/** Fournisseurs : annuaire, site/app, appel, e-mail. */
export default function Suppliers() {
  const { company, can } = useCompany();
  const manage = can('ops_manage');
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: '', contact: '', phone: '', email: '', website: '', notes: '' });
  const { data } = useLive(async () => {
    const { data } = await supabase.from('suppliers').select('*').eq('company_id', company!.id).order('name');
    return (data ?? []) as Supplier[];
  }, ['suppliers'], company?.id);

  async function add() {
    const website = safeWebsite(f.website);
    if (f.website.trim() && !website) return Alert.alert('Site web', 'Adresse invalide. Exemple : www.metro.fr');
    const { error } = await supabase.from('suppliers').insert({ company_id: company!.id, ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])), website });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setF({ name: '', contact: '', phone: '', email: '', website: '', notes: '' }); setAdding(false);
  }

  function act(s: Supplier) {
    const opts: { label: string; run: () => void; danger?: boolean }[] = [];
    if (s.website) opts.push({ label: "Ouvrir l'app ou le site", run: () => Linking.openURL(s.website) });
    if (s.phone) opts.push({ label: `Appeler ${s.phone}`, run: () => Linking.openURL(`tel:${s.phone.replace(/[^+\d]/g, '')}`) });
    if (s.email) opts.push({ label: `Écrire à ${s.email}`, run: () => Linking.openURL(`mailto:${s.email}`) });
    if (manage) opts.push({ label: 'Supprimer', danger: true, run: () => Alert.alert('Supprimer ce fournisseur ?', s.name, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { const { error } = await supabase.from('suppliers').delete().eq('id', s.id); if (error) Alert.alert('Erreur', errorMessage(error)); } },
    ]) });
    if (!opts.length) return;
    showActionSheet({ title: s.name, options: [...opts.map((o) => o.label), 'Annuler'], cancelButtonIndex: opts.length,
      destructiveButtonIndex: opts.findIndex((o) => o.danger) }, (i) => opts[i]?.run());
  }

  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Fournisseurs' }} />
      {manage ? (adding ? (
        <Card style={{ gap: 10 }}>
          <Input label="Nom" placeholder="Metro, Grossiste, Moulin…" value={f.name} onChangeText={set('name')} />
          <Input label="Contact" placeholder="Nom du commercial" value={f.contact} onChangeText={set('contact')} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Input label="Téléphone" keyboardType="phone-pad" value={f.phone} onChangeText={set('phone')} /></View>
            <View style={{ flex: 1 }}><Input label="E-mail" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={set('email')} /></View>
          </View>
          <Input label="Site web (facultatif)" placeholder="www.fournisseur.fr" autoCapitalize="none" keyboardType="url" value={f.website} onChangeText={set('website')} />
          <Input label="Notes" placeholder="Jours de livraison, minimum de commande…" value={f.notes} onChangeText={set('notes')} multiline />
          <Button title="Enregistrer" onPress={add} disabled={!f.name.trim()} />
          <Button variant="ghost" title="Annuler" onPress={() => setAdding(false)} />
        </Card>
      ) : (
        <View style={{ gap: 8 }}>
          <Button icon="library-outline" title="Choisir dans l'annuaire" onPress={() => router.push('/stock/directory')} />
          <Button variant="ghost" icon="add" title="Ajouter à la main" onPress={() => setAdding(true)} />
        </View>
      )) : null}
      {!data?.length ? <Empty icon="people-outline" text="Aucun fournisseur." /> : data.map((s) => (
        <Card key={s.id} onPress={() => act(s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <SupplierLogo name={s.name} site={s.website} />
          <View style={{ flex: 1, gap: 3 }}>
            <Body style={{ fontWeight: '600', fontSize: 16 }}>{s.name}</Body>
            <Body muted style={{ fontSize: 13 }}>{[s.contact, s.phone, s.email, s.website.replace(/^https:\/\/(www\.)?/, '')].filter(Boolean).join(' · ') || 'Aucune coordonnée'}</Body>
            {s.notes ? <Body muted style={{ fontSize: 13 }}>{s.notes}</Body> : null}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
