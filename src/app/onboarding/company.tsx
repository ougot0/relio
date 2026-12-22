import { useState } from 'react';
import { Alert } from 'react-native';
import { useProfileForm } from '../../components/ProfileForm';
import { ImageField } from '../../components/ImageField';
import { SupplierPicker } from '../../components/SupplierPicker';
import { TradePicker } from '../../components/TradePicker';
import { SUPPLIER_CATALOG, catalogUrl } from '../../lib/supplierCatalog';
import { Body, Button, Input, Label, Screen, Title } from '../../components/ui';
import { uploadFile } from '../../lib/files';
import type { Picked } from '../../lib/pickers';
import { errorMessage, supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { TRIAL_DAYS } from '../../lib/plans';

export default function CreateCompany() {
  const { refresh } = useCompany();
  const { session, profile, refreshProfile } = useAuth();
  const form = useProfileForm(profile);
  const [name, setName] = useState('');
  const [trades, setTrades] = useState<string[]>([]);
  const [suppliers, setSuppliers] = useState<string[]>([]);
  const [logo, setLogo] = useState<Picked | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    try {
      if (session) { await form.save(session.user.id); await refreshProfile(); }
      const { data: id, error } = await supabase.rpc('create_company', { p_name: name.trim(), p_trades: trades });
      if (error) throw error;
      if (logo) {
        const path = await uploadFile('company-files', id as string, logo.uri, logo.name, logo.mime);
        await supabase.from('companies').update({ logo_path: path }).eq('id', id);
      }
      const picked = SUPPLIER_CATALOG.filter((x) => suppliers.includes(x.key));
      if (picked.length) {
        await supabase.from('suppliers').insert(picked.map((x) => ({ company_id: id, name: x.name, website: catalogUrl(x), catalog_key: x.key })));
      }
      await refresh();
    } catch (e) {
      Alert.alert('Erreur', errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title sub={`Essai gratuit de ${TRIAL_DAYS} jours, sans engagement.`}>Votre entreprise</Title>
      <Label>Vous</Label>
      {form.fields}
      <Label>L'entreprise</Label>
      <ImageField label="Ajouter un logo" value={logo?.uri ?? null} onChange={setLogo} />
      <Input label="Nom de l'entreprise" value={name} onChangeText={setName} placeholder="Ex. Café Lumière" />
      <Label>Métiers (un ou plusieurs)</Label>
      <TradePicker value={trades} onChange={setTrades} />
      {trades.length ? (
        <>
          <Label>Vos fournisseurs (facultatif)</Label>
          <SupplierPicker trades={trades} value={suppliers} onChange={setSuppliers} />
          <Body muted style={{ fontSize: 13 }}>D'autres sont dans Stock › Fournisseurs › Annuaire.</Body>
        </>
      ) : null}
      <Body muted style={{ fontSize: 14 }}>Le nom, le logo et les métiers restent modifiables ensuite (Accueil, touchez le logo, ou Profil › Entreprise et métiers).</Body>
      <Button title="Créer l'espace" onPress={create} loading={busy} disabled={!form.valid || !name.trim() || trades.length === 0} />
    </Screen>
  );
}
