import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

/**
 * Charge des données et les recharge à chaque changement temps réel
 * sur les tables indiquées (filtrées par entreprise). La RLS s'applique aussi au temps réel.
 */
export function useLive<T>(load: () => Promise<T>, tables: string[], companyId: string | undefined, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(async () => {
    try { setData(await loadRef.current()); } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!companyId) return;
    reload();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const debounced = () => { clearTimeout(timer); timer = setTimeout(reload, 150); };
    let ch = supabase.channel(`live-${tables.join('-')}-${companyId}-${Math.random().toString(36).slice(2)}`);
    for (const t of tables) {
      ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: `company_id=eq.${companyId}` }, debounced);
    }
    ch.subscribe();
    return () => { clearTimeout(timer); supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, reload, tables.join(), ...deps]);

  return { data, loading, reload };
}
