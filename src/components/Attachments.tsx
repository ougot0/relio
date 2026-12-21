import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Image } from 'expo-image';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { signedUrl, useSignedUrl } from '../lib/files';
import { useColors } from '../theme';

export function RemoteImage({ path, size = 220 }: { path: string; size?: number }) {
  const url = useSignedUrl('company-files', path);
  const c = useColors();
  return (
    <Pressable onPress={() => url && Linking.openURL(url)}>
      <Image source={url ? { uri: url } : undefined} contentFit="cover"
        style={{ width: size, height: size * 0.75, borderRadius: 12, backgroundColor: c.border }} />
    </Pressable>
  );
}

export function FileLink({ path, name }: { path: string; name: string }) {
  const c = useColors();
  return (
    <Pressable onPress={async () => { const u = await signedUrl('company-files', path); if (u) Linking.openURL(u); }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: c.soft }}>
      <Ionicons name="document-attach-outline" size={20} color={c.accent} />
      <Text style={{ color: c.text, flexShrink: 1 }} numberOfLines={1}>{name}</Text>
    </Pressable>
  );
}

export function VoicePlayer({ path }: { path: string }) {
  const url = useSignedUrl('company-files', path);
  // downloadFirst : lecture fiable du fichier m4a (pas de streaming partiel)
  const player = useAudioPlayer(url ? { uri: url } : null, { downloadFirst: true });
  const status = useAudioPlayerStatus(player);
  const c = useColors();
  const pct = status.duration ? status.currentTime / status.duration : 0;
  return (
    <Pressable
      accessibilityLabel={status.playing ? 'Pause' : 'Écouter le message vocal'}
      disabled={!status.isLoaded}
      onPress={async () => {
        if (status.playing) return player.pause();
        // Haut-parleur + lecture même en mode silencieux
        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
        if (status.didJustFinish || pct >= 0.99) player.seekTo(0);
        player.play();
      }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 180 }}>
      {status.isLoaded ? <Ionicons name={status.playing ? 'pause-circle' : 'play-circle'} size={34} color={c.accent} /> : <ActivityIndicator style={{ width: 34 }} color={c.muted} />}
      <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: c.border }}>
        <View style={{ width: `${pct * 100}%`, height: 4, borderRadius: 2, backgroundColor: c.accent }} />
      </View>
      <Text style={{ color: c.muted, fontVariant: ['tabular-nums'] }}>{Math.round(status.duration || 0)} s</Text>
    </Pressable>
  );
}
