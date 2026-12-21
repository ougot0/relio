import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { appleAvailable, signInWith, type SocialProvider } from '../lib/socialAuth';
import { errorMessage } from '../lib/supabase';
import { space, useColors } from '../theme';

const GOOGLE_G = `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;

/** Boutons « Continuer avec Apple / Google » (Apple en premier, règle App Store). */
export function SocialButtons({ before }: { before?: () => Promise<void> | void }) {
  const c = useColors();
  const [apple, setApple] = useState(false);
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  useEffect(() => { appleAvailable().then(setApple).catch(() => setApple(false)); }, []);

  async function go(p: SocialProvider) {
    setBusy(p);
    try {
      await before?.();
      await signInWith(p);
    } catch (e) {
      Alert.alert('Connexion impossible', errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const pill = { height: 52, borderRadius: 26, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 10 };
  const dark = c.bg === '#0D0D0C';
  return (
    <View style={{ gap: space.sm }}>
      {apple ? (Platform.OS === 'ios' ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={dark ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={26} style={{ height: 52, opacity: busy ? 0.6 : 1 }} onPress={() => !busy && go('apple')} />
      ) : (
        <Pressable onPress={() => go('apple')} disabled={!!busy} accessibilityRole="button" style={[pill, { backgroundColor: dark ? '#fff' : '#000' }]}>
          {busy === 'apple' ? <ActivityIndicator color={dark ? '#000' : '#fff'} /> : <Text style={{ color: dark ? '#000' : '#fff', fontSize: 17, fontWeight: '600' }}>Continuer avec Apple</Text>}
        </Pressable>
      )) : null}
      <Pressable onPress={() => go('google')} disabled={!!busy} accessibilityRole="button" accessibilityLabel="Continuer avec Google"
        style={[pill, { backgroundColor: c.card, borderWidth: 1, borderColor: c.border }]}>
        {busy === 'google' ? <ActivityIndicator color={c.text} /> : <>
          <SvgXml xml={GOOGLE_G} width={20} height={20} />
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '600' }}>Continuer avec Google</Text>
        </>}
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginVertical: space.xs }}>
        <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
        <Text style={{ color: c.muted, fontSize: 13 }}>ou avec votre e-mail</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
      </View>
    </View>
  );
}
