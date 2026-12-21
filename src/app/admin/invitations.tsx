import { Stack } from 'expo-router';
import { shareMessage } from '../../lib/share';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Chip, Label, Screen } from '../../components/ui';
import { ROLE_LABELS } from '../../lib/permissions';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

interface Invitation { id: string; code: string; role: 'responsable' | 'employe'; expires_at: string; max_uses: number; uses: number; revoked_at: string | null }

export default function Invitations() {
  const { company } = useCompany();
  const c = useColors();
  const [role, setRole] = useState<'employe' | 'responsable'>('employe');
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const { data, reload } = useLive(async () => {
    const { data } = await supabase.from('invitations').select('*').eq('company_id', company!.id).order('created_at', { ascending: false });
    return (data ?? []) as Invitation[];
  }, [], company?.id);

  async function create() {
    setBusy(true);
    const { error } = await supabase.rpc('create_invitation', { p_company: company!.id, p_role: role, p_days: days });
    setBusy(false);
    if (error) Alert.alert('Erreur', errorMessage(error)); else reload();
  }
  function revoke(inv: Invitation) {
    Alert.alert('Révoquer ce code ?', 'Il ne pourra plus être utilisé. Les membres déjà inscrits ne sont pas affectés.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Révoquer', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('revoke_invitation', { p_id: inv.id });
        if (error) Alert.alert('Erreur', errorMessage(error)); else reload();
      } },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: "Codes d'invitation" }} />
      <Card style={{ gap: 10 }}>
        <Label>Rôle attribué</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['employe', 'responsable'] as const).map((r) => <Chip key={r} label={ROLE_LABELS[r]} active={role === r} onPress={() => setRole(r)} />)}
        </View>
        <Label>Validité</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[1, 7, 30].map((d) => <Chip key={d} label={`${d} jour${d > 1 ? 's' : ''}`} active={days === d} onPress={() => setDays(d)} />)}
        </View>
        <Button title="Générer un code" icon="key-outline" onPress={create} loading={busy} />
      </Card>
      {data?.map((inv) => {
        const expired = new Date(inv.expires_at) < new Date();
        const active = !inv.revoked_at && !expired && inv.uses < inv.max_uses;
        return (
          <Card key={inv.id} style={{ gap: 8, opacity: active ? 1 : 0.6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text selectable style={{ fontSize: 22, fontWeight: '700', letterSpacing: 2, color: c.text, fontVariant: ['tabular-nums'] }}>{inv.code}</Text>
              <Badge label={inv.revoked_at ? 'Révoqué' : expired ? 'Expiré' : inv.uses >= inv.max_uses ? 'Épuisé' : 'Actif'} color={active ? c.success : c.muted} />
            </View>
            <Body muted style={{ fontSize: 14 }}>
              {ROLE_LABELS[inv.role]} · {inv.uses}/{inv.max_uses} utilisations · expire le {new Date(inv.expires_at).toLocaleDateString('fr-FR')}
            </Body>
            {active ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}><Button variant="secondary" icon="share-outline" title="Partager"
                  onPress={() => shareMessage(`Rejoignez ${company?.name} sur Relio avec le code : ${inv.code}`)} /></View>
                <View style={{ flex: 1 }}><Button variant="danger" title="Révoquer" onPress={() => revoke(inv)} /></View>
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
