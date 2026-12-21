import { router } from 'expo-router';
import { Alert } from 'react-native';
import { errorMessage, supabase } from '../lib/supabase';
import { useLive } from '../lib/useLive';
import { useAuth } from '../providers/AuthProvider';
import { useCompany } from '../providers/CompanyProvider';
import { tradeLabel } from '../trades';
import type { Channel } from '../types';
import { Row } from './ui';

export function useChannels() {
  const { company } = useCompany();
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
  return { channels: data, newChannel };
}

/** Liste des canaux. `activeId` + `replace` : mode deux colonnes sur ordinateur. */
export function ChannelRows({ channels, activeId, replace }: { channels?: Channel[] | null; activeId?: string; replace?: boolean }) {
  return (
    <>
      {channels?.map((ch) => (
        <Row key={ch.id} icon={ch.is_general ? 'megaphone-outline' : ch.trade ? 'briefcase-outline' : 'chatbubble-outline'}
          title={ch.is_general ? '# Général' : `# ${ch.name}`}
          subtitle={ch.is_general ? 'Tous les employés' : ch.trade ? `Métier : ${tradeLabel(ch.trade)}` : 'Canal personnalisé'}
          active={ch.id === activeId}
          onPress={() => {
            const to = { pathname: '/channel/[id]' as const, params: { id: ch.id, name: ch.name } };
            if (replace) router.replace(to); else router.push(to);
          }} />
      ))}
    </>
  );
}
