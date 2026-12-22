import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { useProfileForm } from '../../components/ProfileForm';
import { Avatar, Body, Button, Chip, Label, Row, Screen } from '../../components/ui';
import { setThemePref, useThemePref } from '../../theme';
import { ROLE_LABELS } from '../../lib/permissions';
import { errorMessage, supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';

export default function ProfileTab() {
  const { session, profile, refreshProfile, signOut } = useAuth();
  const { company, companies, membership, select, refresh } = useCompany();
  const form = useProfileForm(profile);
  const [editing, setEditing] = useState(false);
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  useEffect(() => { if (edit) setEditing(true); }, [edit]);
  const isBoss = membership?.role === 'dirigeant';

  function deleteAccount() {
    const owned = companies.filter((c) => c.owner_id === session?.user.id).map((c) => c.name);
    Alert.alert(
      'Supprimer mon compte ?',
      (owned.length ? `Les entreprises dont vous êtes propriétaire (${owned.join(', ')}) seront supprimées avec toutes leurs données. ` : '') +
        'Cette action est définitive.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive', onPress: async () => {
            const { error } = await supabase.rpc('delete_my_account');
            if (error) return Alert.alert('Erreur', errorMessage(error));
            await signOut();
          },
        },
      ],
    );
  }

  async function save() {
    try { await form.save(session!.user.id); await refreshProfile(); await refresh(); setEditing(false); }
    catch (e) { Alert.alert('Erreur', errorMessage(e)); }
  }

  function leave() {
    Alert.alert('Quitter l\'entreprise ?', 'Vous perdrez l\'accès à son espace.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Quitter', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('remove_member', { p_company: company!.id, p_user: session!.user.id });
        if (error) Alert.alert('Erreur', errorMessage(error)); else refresh();
      } },
    ]);
  }

  return (
    <Screen>
      {editing ? (
        <>{form.fields}<Button title="Enregistrer" onPress={save} disabled={!form.valid} /><Button variant="ghost" title="Annuler" onPress={() => setEditing(false)} /></>
      ) : (
        <View style={{ alignItems: 'center', gap: 8, marginVertical: 12 }}>
          <Avatar path={profile?.avatar_path} name={`${profile?.first_name} ${profile?.last_name}`} size={88} />
          <Body style={{ fontSize: 22, fontWeight: '700' }}>{profile?.first_name} {profile?.last_name}</Body>
          <Body muted>{membership ? ROLE_LABELS[membership.role] : ''} · {company?.name}</Body>
          <Button variant="ghost" title="Modifier mon profil" onPress={() => setEditing(true)} />
        </View>
      )}

      {isBoss || membership?.role === 'responsable' ? <Label>Administration</Label> : null}
      {isBoss || membership?.role === 'responsable' ? <Row icon="people-outline" title="Membres et autorisations" onPress={() => router.push('/admin/members')} /> : null}
      {isBoss || membership?.role === 'responsable' ? <Row icon="flag-outline" title="Messages signalés" onPress={() => router.push('/admin/reports')} /> : null}
      {isBoss ? (
        <>
          <Row icon="key-outline" title="Codes d'invitation" onPress={() => router.push('/admin/invitations')} />
          <Row icon="business-outline" title="Entreprise et métiers" onPress={() => router.push('/admin/company')} />
        </>
      ) : null}

      {companies.length > 1 ? <Label>Changer d'entreprise</Label> : null}
      {companies.length > 1 ? companies.filter((c) => c.id !== company?.id).map((c) => (
        <Row key={c.id} icon="swap-horizontal-outline" title={c.name} onPress={() => select(c.id)} />
      )) : null}

      <Label>Apparence</Label>
      <AppearancePicker />

      <Label>Compte</Label>
      <Row icon="mail-outline" title={session?.user.email ?? ''} />
      <Row icon="hand-left-outline" title="Membres bloqués" onPress={() => router.push('/blocked')} />
      {!isBoss ? <Button variant="danger" title="Quitter l'entreprise" onPress={leave} /> : null}
      <Button variant="secondary" title="Se déconnecter" onPress={signOut} />
      <Row icon="shield-checkmark-outline" title="Confidentialité" onPress={() => router.push('/privacy')} />
      <Row icon="help-circle-outline" title="Assistance" onPress={() => router.push('/support')} />
      <Button variant="ghost" title="Supprimer mon compte" onPress={deleteAccount} />
    </Screen>
  );
}

function AppearancePicker() {
  const p = useThemePref();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Chip label="Automatique" active={p === 'auto'} onPress={() => setThemePref('auto')} />
      <Chip label="Clair" active={p === 'light'} onPress={() => setThemePref('light')} />
      <Chip label="Sombre" active={p === 'dark'} onPress={() => setThemePref('dark')} />
    </View>
  );
}
