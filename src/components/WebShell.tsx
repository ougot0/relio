import { Ionicons } from '@expo/vector-icons';
import { isHovered } from '../lib/hover';
import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSignedUrl } from '../lib/files';
import { supabase } from '../lib/supabase';
import { useLive } from '../lib/useLive';
import { useAuth } from '../providers/AuthProvider';
import { useCompany } from '../providers/CompanyProvider';
import { display, useColors } from '../theme';
import type { IconName } from './ui';

/** À partir de cette largeur (ordinateur), barre latérale à la place des onglets du bas. */
export const DESKTOP = 1024;

export function useDesktop() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP;
}

interface Item { href: string; label: string; icon: IconName; match: (p: string) => boolean; badge?: number }

function NavItem({ it, active }: { it: Item; active: boolean }) {
  const c = useColors();
  return (
    <Pressable onPress={() => router.navigate(it.href as never)} accessibilityRole="link" accessibilityLabel={it.label}
      accessibilityState={{ selected: active }}
      style={(st) => ({
        flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10,
        backgroundColor: active ? c.soft : isHovered(st) ? c.soft + 'AA' : 'transparent',
      })}>
      <Ionicons name={it.icon} size={19} color={active ? c.text : c.muted} />
      <Text style={{ flex: 1, fontSize: 14.5, color: active ? c.text : c.muted, fontWeight: active ? '600' : '400' }}>{it.label}</Text>
      {active ? <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: c.gold }} /> : null}
      {it.badge ? (
        <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{it.badge > 99 ? '99+' : it.badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function Sidebar() {
  const c = useColors();
  const path = usePathname();
  const { company, membership } = useCompany();
  const { profile, session } = useAuth();
  const uid = session?.user.id;
  const logo = useSignedUrl('company-files', company?.logo_path);
  const role = membership?.role;
  const { data: unread } = useLive(async () => {
    const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', uid!).is('read_at', null);
    return count ?? 0;
  }, ['notifications'], company?.id, [uid]);

  const starts = (...p: string[]) => (x: string) => p.some((s) => x === s || x.startsWith(s + '/'));
  const main: Item[] = [
    { href: '/', label: 'Accueil', icon: 'home-outline', match: (x) => x === '/' },
    { href: '/messages', label: 'Messages', icon: 'chatbubbles-outline', match: starts('/messages', '/channel') },
    { href: '/library', label: 'Bibliothèque', icon: 'library-outline', match: starts('/library', '/item') },
    { href: '/tasks', label: 'Tâches', icon: 'checkmark-done-outline', match: starts('/tasks', '/task', '/handovers') },
    { href: '/stock', label: 'Stock', icon: 'cube-outline', match: starts('/stock') },
    { href: '/ops', label: 'Opérations', icon: 'grid-outline', match: starts('/ops') },
    { href: '/rh/pointage', label: 'RH', icon: 'time-outline', match: starts('/rh') },
  ];
  const secondary: Item[] = [
    { href: '/search', label: 'Recherche', icon: 'search-outline', match: starts('/search') },
    { href: '/notifications', label: 'Notifications', icon: 'notifications-outline', match: starts('/notifications'), badge: unread ?? 0 },
    { href: '/profile', label: 'Profil', icon: 'person-circle-outline', match: starts('/profile') },
  ];
  if (role === 'dirigeant' || role === 'responsable') {
    secondary.push({ href: '/admin/members', label: 'Administration', icon: 'shield-outline', match: starts('/admin') });
  }

  return (
    <View style={{ width: 248, borderRightWidth: 1, borderRightColor: c.border, backgroundColor: c.card }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 2, flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 18 }}>
          <Image source={require('../../assets/logo-mark.png')} style={{ width: 30, height: 30, borderRadius: 8 }} accessibilityLabel="Relio" />
          <Text style={{ fontFamily: display, fontSize: 22, color: c.text, letterSpacing: -0.2 }}>Relio</Text>
        </View>
        <Pressable onPress={() => role === 'dirigeant' && router.navigate('/admin/company')} disabled={role !== 'dirigeant'}
          accessibilityLabel="Entreprise"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: c.border, marginBottom: 16 }}>
          {logo ? <Image source={{ uri: logo }} style={{ width: 34, height: 34, borderRadius: 9 }} contentFit="cover" /> : (
            <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: c.accentText, fontFamily: display, fontSize: 17 }}>{company?.name?.[0]?.toUpperCase() ?? 'R'}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }} numberOfLines={1}>{company?.name}</Text>
            <Text style={{ color: c.muted, fontSize: 12 }} numberOfLines={1}>{profile?.first_name} {profile?.last_name}</Text>
          </View>
        </Pressable>
        {main.map((it) => <NavItem key={it.href} it={it} active={it.match(path)} />)}
        <View style={{ height: 1, backgroundColor: c.border, marginVertical: 12, marginHorizontal: 8 }} />
        {secondary.map((it) => <NavItem key={it.href} it={it} active={it.match(path)} />)}
        <View style={{ flex: 1 }} />
        <Text style={{ color: c.muted, fontSize: 11, paddingHorizontal: 12, paddingTop: 16 }}>Relio · même compte que l'app iPhone</Text>
      </ScrollView>
    </View>
  );
}

/** Ordinateur : barre latérale + contenu. Ailleurs (iPhone, tablette, mobile web) : contenu seul. */
export function WebShell({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const desktop = useDesktop();
  if (!desktop || !enabled) return <>{children}</>;
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <Sidebar />
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
    </View>
  );
}
