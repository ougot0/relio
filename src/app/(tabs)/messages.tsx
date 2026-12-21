import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { ChannelRows, useChannels } from '../../components/ChannelList';
import { HeaderButton, Screen } from '../../components/ui';
import { useDesktop } from '../../components/WebShell';
import { useCompany } from '../../providers/CompanyProvider';
import { display, useColors } from '../../theme';

export default function Messages() {
  const { can } = useCompany();
  const { channels, newChannel } = useChannels();
  const desktop = useDesktop();
  const c = useColors();
  const header = can('channels_manage') ? (
    <Stack.Screen options={{ headerRight: () => <HeaderButton icon="add-circle-outline" label="Nouveau canal" onPress={newChannel} /> }} />
  ) : null;

  // Ordinateur : liste à gauche, invitation à choisir une conversation à droite.
  if (desktop) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
        {header}
        <ScrollView style={{ width: 340, flexGrow: 0, borderRightWidth: 1, borderRightColor: c.border }} contentContainerStyle={{ padding: 16, gap: 10 }}>
          <ChannelRows channels={channels} />
        </ScrollView>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 }}>
          <Ionicons name="chatbubbles-outline" size={40} color={c.gold} />
          <Text style={{ fontFamily: display, fontSize: 24, color: c.text }}>Choisissez une conversation</Text>
          <Text style={{ color: c.muted, fontSize: 15 }}>Les messages arrivent en temps réel, ici comme sur l'iPhone.</Text>
        </View>
      </View>
    );
  }

  return (
    <Screen>
      {header}
      <ChannelRows channels={channels} />
    </Screen>
  );
}
