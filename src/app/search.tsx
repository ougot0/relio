import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Empty, Input, Row, Screen } from '../components/ui';
import { supabase } from '../lib/supabase';
import { STATUS } from '../lib/taskMeta';
import { useCompany } from '../providers/CompanyProvider';
import { categoryLabel } from '../trades';
import type { TaskStatus } from '../types';

interface Hit { kind: 'library' | 'message' | 'task'; id: string; title: string; snippet: string; ref: string }

export default function Search() {
  const { company } = useCompany();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);

  useEffect(() => {
    if (q.trim().length < 2) return setHits([]);
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('search_all', { p_company: company!.id, q: q.trim() });
      setHits((data ?? []) as Hit[]);
    }, 250);
    return () => clearTimeout(t);
  }, [q, company]);

  function open(h: Hit) {
    if (h.kind === 'library') router.push(`/item/${h.id}`);
    else if (h.kind === 'task') router.push(`/task/${h.id}`);
    else router.push({ pathname: '/channel/[id]', params: { id: h.ref, name: h.title } });
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Recherche' }} />
      <Input autoFocus placeholder="Fiches, messages, tâches…" value={q} onChangeText={setQ} clearButtonMode="while-editing" returnKeyType="search" />
      {q.trim().length >= 2 && hits.length === 0 ? <Empty icon="search-outline" text="Aucun résultat." /> : null}
      {hits.map((h) => (
        <Row key={`${h.kind}-${h.id}`} onPress={() => open(h)}
          icon={h.kind === 'library' ? 'document-text-outline' : h.kind === 'task' ? 'checkmark-done-outline' : 'chatbubble-outline'}
          title={h.kind === 'message' ? `# ${h.title}` : h.title}
          subtitle={h.kind === 'library' ? `${categoryLabel(h.ref)}${h.snippet ? ` · ${h.snippet}` : ''}` : h.kind === 'task' ? `Tâche · ${STATUS[h.ref as TaskStatus]}` : h.snippet} />
      ))}
    </Screen>
  );
}
