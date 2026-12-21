import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { Avatar, Body, Button, Card, Chip, Label, Screen } from '../../components/ui';
import { can, PERMISSIONS, ROLE_LABELS, type Permission } from '../../lib/permissions';
import { errorMessage, supabase } from '../../lib/supabase';
import { useCompany, type Member } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';
import type { Role } from '../../types';

function MemberCard({ m, editable, isMe, onSaved }: { m: Member; editable: boolean; isMe: boolean; onSaved: () => void }) {
  const { company } = useCompany();
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>(m.role);
  const [perms, setPerms] = useState<Record<string, boolean>>(m.permissions ?? {});
  const name = `${m.profile.first_name} ${m.profile.last_name}`.trim() || 'Sans nom';

  async function save() {
    const { error } = await supabase.rpc('update_member', { p_company: company!.id, p_user: m.user_id, p_role: role, p_permissions: perms });
    if (error) Alert.alert('Erreur', errorMessage(error)); else { setOpen(false); onSaved(); }
  }
  function remove() {
    Alert.alert(`Retirer ${name} ?`, "Il perdra immédiatement l'accès à l'entreprise.", [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Retirer', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('remove_member', { p_company: company!.id, p_user: m.user_id });
        if (error) Alert.alert('Erreur', errorMessage(error)); else onSaved();
      } },
    ]);
  }

  return (
    <Card onPress={editable ? () => setOpen(!open) : isMe ? () => router.push({ pathname: '/profile', params: { edit: String(Date.now()) } }) : undefined} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar path={m.profile.avatar_path} name={name} />
        <View style={{ flex: 1 }}>
          <Body style={{ fontWeight: '600' }}>{name}</Body>
          <Body muted style={{ fontSize: 14 }}>{ROLE_LABELS[m.role]}{m.user_id === company?.owner_id ? ' · Propriétaire' : ''}{isMe ? ' · Vous (modifier mon profil)' : ''}</Body>
        </View>
      </View>
      {open ? (
        <>
          <Label>Rôle</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['dirigeant', 'responsable', 'employe'] as Role[]).map((r) => (
              <Chip key={r} label={ROLE_LABELS[r]} active={role === r} onPress={() => { setRole(r); setPerms({}); }} />
            ))}
          </View>
          {role !== 'dirigeant' ? (
            <>
              <Label>Autorisations</Label>
              {(Object.keys(PERMISSIONS) as Permission[]).map((p) => (
                <View key={p} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ flex: 1, color: c.text, fontSize: 15 }}>{PERMISSIONS[p]}</Text>
                  <Switch value={can({ role, permissions: perms }, p)} onValueChange={(v) => setPerms({ ...perms, [p]: v })} />
                </View>
              ))}
            </>
          ) : <Body muted>Le dirigeant dispose de toutes les autorisations.</Body>}
          <Button title="Enregistrer" onPress={save} />
          <Button variant="danger" title="Retirer de l'entreprise" onPress={remove} />
        </>
      ) : null}
    </Card>
  );
}

export default function Members() {
  const { members, membership, company, refresh } = useCompany();
  const isBoss = membership?.role === 'dirigeant';
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Membres' }} />
      <Body muted>{members.length} / {company?.max_members} membres{isBoss ? ' · Touchez un membre pour gérer son rôle et ses autorisations.' : ''}</Body>
      {members.map((m) => (
        <MemberCard key={m.user_id} m={m} onSaved={refresh} isMe={m.user_id === membership?.user_id}
          editable={isBoss && m.user_id !== company?.owner_id && m.user_id !== membership?.user_id} />
      ))}
    </Screen>
  );
}
