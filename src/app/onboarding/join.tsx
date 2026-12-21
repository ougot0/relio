import { useState } from 'react';
import { Alert } from 'react-native';
import { useProfileForm } from '../../components/ProfileForm';
import { Button, Input, Label, Screen, Title } from '../../components/ui';
import { errorMessage, supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';

export default function Join() {
  const { session, profile, refreshProfile } = useAuth();
  const { refresh } = useCompany();
  const form = useProfileForm(profile);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  async function join() {
    if (!session) return;
    setBusy(true);
    try {
      await form.save(session.user.id);
      await refreshProfile();
      const { data, error } = await supabase.rpc('join_company', { p_code: code });
      if (error) throw error;
      if (!data) throw new Error("Code d'invitation invalide, expiré ou révoqué.");
      await refresh();
    } catch (e) {
      Alert.alert('Impossible de rejoindre', errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title sub="Complétez votre profil puis saisissez le code transmis par votre entreprise.">Rejoindre</Title>
      {form.fields}
      <Label>Code d'invitation</Label>
      <Input value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="ABCDE-FGHJK" autoCapitalize="characters" autoCorrect={false}
        style={{ fontSize: 20, letterSpacing: 2, textAlign: 'center', fontWeight: '600' }} />
      <Button title="Rejoindre l'entreprise" onPress={join} loading={busy} disabled={!form.valid || code.replace(/\W/g, '').length < 10} />
    </Screen>
  );
}
