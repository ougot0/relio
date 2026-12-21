import { setAudioModeAsync } from 'expo-audio';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { DialogHost } from '../components/DialogHost';
import { Loading } from '../components/ui';
import { WebShell } from '../components/WebShell';
import '../lib/dialog';
import { registerPush } from '../lib/push';
import { isConfigured } from '../lib/supabase';
import { useWebTitle } from '../lib/webTitle';
import { AuthProvider, useAuth } from '../providers/AuthProvider';
import { CompanyProvider, useCompany } from '../providers/CompanyProvider';
import { display, useColors } from '../theme';

function Gate() {
  const { session, loading } = useAuth();
  const { companies, loading: cLoading } = useCompany();
  const segments = useSegments();
  const c = useColors();

  useEffect(() => {
    if (loading || (session && cLoading)) return;
    const top = segments[0];
    if (top === 'oauth' || top === 'confirmed' || top === 'privacy' || top === 'support' || top === '+not-found' || top === 'reset-password' || top === 'auth-callback') return; // pages web publiques
    if (!session) {
      if (top !== '(auth)') router.replace('/welcome');
    } else if (companies.length === 0) {
      if (top !== 'onboarding') router.replace('/onboarding');
    } else if (top === '(auth)' || top === 'onboarding') {
      router.replace('/');
    }
  }, [session, loading, cLoading, companies.length, segments]);

  useEffect(() => { if (session) registerPush(session.user.id); }, [session]);
  useEffect(() => { setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}); }, []);

  useWebTitle();
  const top = segments[0] as string | undefined;
  const shell = !!session && companies.length > 0 && !['(auth)', 'onboarding', 'oauth', 'confirmed', '+not-found', 'reset-password', 'auth-callback'].includes(top ?? '');

  if (loading) return <Loading />;
  return (
    <WebShell enabled={shell}>
    <Stack screenOptions={{
      headerTintColor: c.accent, headerStyle: { backgroundColor: c.bg }, headerTitleStyle: { color: c.text, fontFamily: display },
      headerShadowVisible: false, contentStyle: { backgroundColor: c.bg }, headerBackButtonDisplayMode: 'minimal',
    }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
    </Stack>
    </WebShell>
  );
}

export default function RootLayout() {
  if (!isConfigured) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontSize: 16, textAlign: 'center' }}>
          Configuration manquante : définissez EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY (voir README).
        </Text>
      </View>
    );
  }
  return (
    <AuthProvider>
      <CompanyProvider>
        <StatusBar style="auto" />
        <Gate />
        <DialogHost />
      </CompanyProvider>
    </AuthProvider>
  );
}
