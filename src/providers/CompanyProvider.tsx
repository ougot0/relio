import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { can, type Permission } from '../lib/permissions';
import { supabase } from '../lib/supabase';
import { categoriesFor, type Category } from '../trades';
import type { Company, Membership, Profile } from '../types';
import { useAuth } from './AuthProvider';

export type Member = Membership & { profile: Profile };

interface CompanyCtx {
  loading: boolean;
  companies: Company[];
  company: Company | null;
  membership: Membership | null;
  members: Member[];
  memberName: (id: string | null | undefined) => string;
  member: (id: string | null | undefined) => Member | undefined;
  categories: Category[];
  /** Catégories créées par l'entreprise (id base de données) */
  customCategories: { id: string; key: string; label: string }[];
  categoryLabel: (key: string) => string;
  can: (p: Permission) => boolean;
  select: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}
const Ctx = createContext<CompanyCtx>(null as unknown as CompanyCtx);
const KEY = 'relio.company';

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [custom, setCustom] = useState<{ id: string; label: string; icon: string }[]>([]);

  const refresh = useCallback(async () => {
    if (!uid) { setCompanies([]); setMembers([]); setLoading(false); return; }
    const { data } = await supabase.from('companies').select('*').order('created_at');
    const list = (data ?? []) as Company[];
    setCompanies(list);
    const saved = await AsyncStorage.getItem(KEY);
    const id = list.find((c) => c.id === saved)?.id ?? list[0]?.id ?? null;
    setCurrentId(id);
    if (id) {
      const { data: ms } = await supabase.from('memberships')
        .select('company_id, user_id, role, permissions, profile:profiles(id, first_name, last_name, avatar_path)')
        .eq('company_id', id);
      setMembers((ms ?? []) as unknown as Member[]);
      const { data: cats } = await supabase.from('library_categories').select('id, label, icon').eq('company_id', id).order('created_at');
      setCustom(cats ?? []);
    } else { setMembers([]); setCustom([]); }
    setLoading(false);
  }, [uid]);

  useEffect(() => { setLoading(true); refresh(); }, [refresh]);

  // Membres et paramètres de l'entreprise synchronisés en temps réel
  useEffect(() => {
    if (!currentId) return;
    const ch = supabase.channel(`company-${currentId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'companies', filter: `id=eq.${currentId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'library_categories', filter: `company_id=eq.${currentId}` }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [currentId, refresh]);

  const value = useMemo<CompanyCtx>(() => {
    const company = companies.find((c) => c.id === currentId) ?? null;
    const membership = members.find((m) => m.user_id === uid) ?? null;
    const member = (id: string | null | undefined) => members.find((m) => m.user_id === id);
    const categories: Category[] = [
      ...categoriesFor(company?.trades ?? []),
      ...custom.map((x) => ({ key: `c_${x.id}`, label: x.label, icon: x.icon, sections: ['text', 'fields', 'ingredients', 'steps', 'checklist', 'photos', 'attachments'] as Category['sections'] })),
    ];
    return {
      loading, companies, company, membership, members, member,
      memberName: (id) => {
        const p = member(id)?.profile;
        return p ? `${p.first_name} ${p.last_name}`.trim() || 'Sans nom' : 'Ancien membre';
      },
      categories,
      customCategories: custom.map((x) => ({ id: x.id, key: `c_${x.id}`, label: x.label })),
      categoryLabel: (key) => categories.find((x) => x.key === key)?.label ?? key,
      can: (p) => can(membership, p),
      select: async (id) => { await AsyncStorage.setItem(KEY, id); setCurrentId(id); await refresh(); },
      refresh,
    };
  }, [companies, currentId, members, custom, uid, loading, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCompany = () => useContext(Ctx);
