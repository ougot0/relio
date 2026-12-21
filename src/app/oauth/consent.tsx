// Page web d'autorisation OAuth (connecteur Claude) : Site URL + /oauth/consent.
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Body, Button, Card, Input, Loading, Screen } from '../../components/ui';
import { errorMessage, supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { display, space, useColors } from '../../theme';

type Details = { client: { name?: string; client_name?: string }; scope: string };

const go = (url: string) => { if (Platform.OS === 'web') window.location.href = url; };

export default function Consent() {
  const { authorization_id: id } = useLocalSearchParams<{ authorization_id?: string }>();
  const { session, loading } = useAuth();
  const c = useColors();
  const [details, setDetails] = useState<Details | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const load = useCallback(async () => {
    if (!id) return setErr('Demande d\'autorisation invalide.');
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
    if (error) return setErr(errorMessage(error));
    if ('redirect_url' in data) return go(data.redirect_url);
    setDetails(data as unknown as Details);
  }, [id]);

  useEffect(() => { if (session) load(); }, [session, load]);

  async function signIn() {
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setErr(errorMessage(error));
    setBusy(false);
  }

  async function decide(approve: boolean) {
    setBusy(true);
    const fn = approve ? supabase.auth.oauth.approveAuthorization : supabase.auth.oauth.denyAuthorization;
    const { data, error } = await fn.call(supabase.auth.oauth, id!, { skipBrowserRedirect: true });
    if (error) { setErr(errorMessage(error)); setBusy(false); return; }
    go(data.redirect_url);
  }

  if (loading) return <Loading />;
  const app = details?.client?.name || details?.client?.client_name || 'Claude';

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ alignItems: 'center', gap: space.md, marginTop: 48, marginBottom: space.lg }}>
        <Image source={require('../../../assets/logo-mark.png')} style={{ width: 56, height: 55 }} contentFit="contain" />
        <Text style={{ fontFamily: display, fontSize: 30, color: c.text }}>Relio</Text>
        <View style={{ width: 32, height: 1.5, backgroundColor: c.gold }} />
      </View>
      {!session ? (
        <Card style={{ gap: space.md }}>
          <Body>Connectez-vous avec votre compte Relio pour autoriser l'accès.</Body>
          <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <Input label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry />
          <Button title="Se connecter" onPress={signIn} loading={busy} disabled={!email || !password} />
        </Card>
      ) : details ? (
        <Card style={{ gap: space.md }}>
          <Text style={{ fontFamily: display, fontSize: 22, color: c.text }}>{app} souhaite accéder à Relio</Text>
          <Body muted>Connecté en tant que {session.user.email}</Body>
          <Body>
            {app} pourra, en votre nom et selon vos autorisations dans chaque entreprise : lire et créer des fiches
            (recettes, fiches techniques, procédures), gérer des catégories, des tâches et des consignes, lire et publier des messages.
          </Body>
          <Body muted style={{ fontSize: 13 }}>Vous pourrez retirer cet accès à tout moment depuis Claude.</Body>
          <Button title="Autoriser" onPress={() => decide(true)} loading={busy} />
          <Button variant="ghost" title="Refuser" onPress={() => decide(false)} disabled={busy} />
        </Card>
      ) : !err ? <Loading /> : null}
      {err ? <Body style={{ color: c.danger, textAlign: 'center' }}>{err}</Body> : null}
    </Screen>
  );
}
