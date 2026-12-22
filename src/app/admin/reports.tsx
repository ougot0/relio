// Messages signalés : le dirigeant et les responsables traitent les signalements (règle App Store 1.2).
import { router, Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';
import { Body, Button, Card, Chip, Screen } from '../../components/ui';
import { showActionSheet } from '../../lib/dialog';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

type Report = {
  id: string; message_id: string | null; reported_user: string | null; reporter_id: string | null;
  reason: string; excerpt: string; status: 'ouvert' | 'traite'; created_at: string;
};

export default function Reports() {
  const { company, memberName } = useCompany();
  const c = useColors();
  const [items, setItems] = useState<Report[]>([]);
  const [all, setAll] = useState(false);
  const load = useCallback(async () => {
    if (!company) return;
    let q = supabase.from('content_reports').select('*').eq('company_id', company.id).order('created_at', { ascending: false }).limit(100);
    if (!all) q = q.eq('status', 'ouvert');
    const { data } = await q;
    setItems((data ?? []) as Report[]);
  }, [company, all]);
  useLive(load, ['content_reports'], company?.id, [all]);

  async function setStatus(r: Report, status: Report['status']) {
    const { error } = await supabase.from('content_reports').update({ status }).eq('id', r.id);
    if (error) return Alert.alert('Erreur', errorMessage(error));
    load();
  }

  function act(r: Report) {
    const opts = [...(r.message_id ? ['Supprimer le message'] : []), r.status === 'ouvert' ? 'Marquer comme traité' : 'Rouvrir', 'Gérer les membres', 'Annuler'];
    showActionSheet({ options: opts, cancelButtonIndex: opts.length - 1, destructiveButtonIndex: opts.indexOf('Supprimer le message') }, async (i) => {
      const o = opts[i];
      if (o === 'Supprimer le message') {
        const { error } = await supabase.from('messages').delete().eq('id', r.message_id!);
        if (error) return Alert.alert('Erreur', errorMessage(error));
        await setStatus(r, 'traite');
      }
      if (o === 'Marquer comme traité') setStatus(r, 'traite');
      if (o === 'Rouvrir') setStatus(r, 'ouvert');
      if (o === 'Gérer les membres') router.push('/admin/members');
    });
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Messages signalés' }} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="À traiter" active={!all} onPress={() => setAll(false)} />
        <Chip label="Tous" active={all} onPress={() => setAll(true)} />
      </View>
      {!items.length ? <Body muted>Aucun signalement {all ? '' : 'à traiter'}.</Body> : null}
      {items.map((r) => (
        <Card key={r.id} style={{ gap: 6 }}>
          <Body style={{ fontWeight: '600' }}>{r.reason || 'Signalement'} · {r.reported_user ? memberName(r.reported_user) : 'Ancien membre'}</Body>
          <Body muted style={{ fontStyle: 'italic' }}>« {r.excerpt} »</Body>
          <Body muted style={{ fontSize: 13 }}>
            Signalé par {r.reporter_id ? memberName(r.reporter_id) : 'un ancien membre'} · {new Date(r.created_at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            {r.status === 'traite' ? ' · Traité' : ''}{!r.message_id ? ' · message supprimé' : ''}
          </Body>
          <Button variant="secondary" title="Agir" onPress={() => act(r)} />
        </Card>
      ))}
      <Body muted style={{ fontSize: 13, color: c.muted }}>Traitez chaque signalement sous 24 heures : supprimez le message et, si besoin, retirez le membre de l'entreprise.</Body>
    </Screen>
  );
}
