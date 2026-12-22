// Membres bloqués : leurs messages sont masqués pour moi.
import { Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { Body, Button, Card, Screen } from '../components/ui';
import { errorMessage, supabase } from '../lib/supabase';
import { useLive } from '../lib/useLive';
import { useCompany } from '../providers/CompanyProvider';

export default function Blocked() {
  const { company, memberName } = useCompany();
  const [ids, setIds] = useState<string[]>([]);
  const load = useCallback(async () => {
    if (!company) return;
    const { data } = await supabase.from('user_blocks').select('blocked_id').eq('company_id', company.id);
    setIds((data ?? []).map((d: { blocked_id: string }) => d.blocked_id));
  }, [company]);
  useLive(load, ['user_blocks'], company?.id, []);

  async function unblock(id: string) {
    const { error } = await supabase.from('user_blocks').delete().eq('company_id', company!.id).eq('blocked_id', id);
    if (error) return Alert.alert('Erreur', errorMessage(error));
    load();
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Membres bloqués' }} />
      {!ids.length ? <Body muted>Vous n'avez bloqué personne. Pour bloquer un membre, appuyez longuement sur un de ses messages.</Body> : null}
      {ids.map((id) => (
        <Card key={id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Body>{memberName(id)}</Body>
          <Button variant="ghost" title="Débloquer" onPress={() => unblock(id)} />
        </Card>
      ))}
    </Screen>
  );
}
