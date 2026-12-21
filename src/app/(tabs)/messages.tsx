import { router, Stack } from 'expo-router';
import { Alert } from 'react-native';
import { HeaderButton, Row, Screen } from '../../components/ui';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { tradeLabel } from '../../trades';
import type { Channel } from '../../types';

export default function Messages() {
  const { company, can } = useCompany();
  const { session } = useAuth();
  const { data } = useLive(async () => {
    const { data } = await supabase.from('channels').select('*').eq('company_id', company!.id).order('is_general', { ascending: false }).order('name');
    return (data ?? []) as Channel[];
  }, ['channels'], company?.id);

  function newChannel() {
    Alert.prompt('Nouveau canal', 'Nom du canal (service, équipe…)', async (name) => {
      if (!name?.trim()) return;
      const { error } = await supabase.from('channels').insert({ company_id: company!.id, name: name.trim(), created_by: session!.user.id });
      if (error) Alert.alert('Erreur', errorMessage(error));
    });
  }

  return (
    <Screen>
      {can('channels_manage') ? (
        <Stack.Screen options={{ headerRight: () => <HeaderButton icon="add-circle-outline" label="Nouveau canal" onPress={newChannel} /> }} />
      ) : null}
      {data?.map((ch) => (
        <Row key={ch.id} icon={ch.is_general ? 'megaphone-outline' : ch.trade ? 'briefcase-outline' : 'chatbubble-outline'}
          title={ch.is_general ? '# Général' : `# ${ch.name}`}
          subtitle={ch.is_general ? 'Tous les employés' : ch.trade ? `Métier : ${tradeLabel(ch.trade)}` : 'Canal personnalisé'}
          onPress={() => router.push({ pathname: '/channel/[id]', params: { id: ch.id, name: ch.name } })} />
      ))}
    </Screen>
  );
}
