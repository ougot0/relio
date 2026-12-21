import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { IconName } from '../../components/ui';
import { useDesktop } from '../../components/WebShell';
import { display, useColors } from '../../theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Accueil', icon: 'home-outline' },
  { name: 'messages', title: 'Messages', icon: 'chatbubbles-outline' },
  { name: 'library', title: 'Bibliothèque', icon: 'library-outline' },
  { name: 'tasks', title: 'Tâches', icon: 'checkmark-done-outline' },
  { name: 'profile', title: 'Profil', icon: 'person-circle-outline' },
];

export default function TabsLayout() {
  const c = useColors();
  const desktop = useDesktop(); // ordinateur : la barre latérale remplace les onglets
  return (
    <Tabs screenOptions={{
      tabBarStyle: desktop ? { display: 'none' } : { backgroundColor: c.card, borderTopColor: c.border, borderTopWidth: 0.5 },
      tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted,
      headerStyle: { backgroundColor: c.bg }, headerShadowVisible: false, headerTitleStyle: { color: c.text, fontFamily: display, fontSize: 19 },
      tabBarLabelStyle: { fontSize: 11, letterSpacing: 0.2 },
    }}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: t.title,
          tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} color={color as string} size={size} />,
        }} />
      ))}
    </Tabs>
  );
}
