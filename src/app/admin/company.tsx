import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { ImageField } from '../../components/ImageField';
import { TradePicker } from '../../components/TradePicker';
import { Body, Button, Input, Label, Screen } from '../../components/ui';
import { uploadFile, useSignedUrl } from '../../lib/files';
import type { Picked } from '../../lib/pickers';
import { errorMessage, supabase } from '../../lib/supabase';
import { useCompany } from '../../providers/CompanyProvider';

export default function CompanySettings() {
  const { company, refresh } = useCompany();
  const [name, setName] = useState(company?.name ?? '');
  const [trades, setTrades] = useState<string[]>(company?.trades ?? []);
  const [logo, setLogo] = useState<Picked | null>(null);
  const [busy, setBusy] = useState(false);
  const current = useSignedUrl('company-files', company?.logo_path);

  async function save() {
    setBusy(true);
    try {
      const patch: Record<string, unknown> = { name: name.trim(), trades };
      if (logo) patch.logo_path = await uploadFile('company-files', company!.id, logo.uri, logo.name, logo.mime);
      const { error } = await supabase.from('companies').update(patch).eq('id', company!.id);
      if (error) throw error;
      await refresh();
      Alert.alert('Enregistré', 'Les paramètres de l\'entreprise ont été mis à jour.');
    } catch (e) {
      Alert.alert('Erreur', errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Entreprise' }} />
      <ImageField label="Modifier le logo" value={logo?.uri ?? current} onChange={setLogo} />
      <Input label="Nom" value={name} onChangeText={setName} />
      <Label>Métiers</Label>
      <Body muted style={{ fontSize: 14 }}>
        Les catégories communes sont partagées entre métiers. Retirer un métier masque ses catégories sans supprimer les fiches.
      </Body>
      <TradePicker value={trades} onChange={setTrades} />
      <Button title="Enregistrer" onPress={save} loading={busy} disabled={!name.trim() || trades.length === 0} />
    </Screen>
  );
}
