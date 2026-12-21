// Page web ouverte depuis l'e-mail « Mot de passe oublié » : choisir un nouveau mot de passe.
import { Image } from 'expo-image';
import { Stack, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Body, Button, Input, Screen } from '../components/ui';
import { errorMessage, supabase } from '../lib/supabase';
import { display, space, useColors } from '../theme';

type State = 'loading' | 'ready' | 'invalid' | 'done';

export default function ResetPassword() {
  const c = useColors();
  const [state, setState] = useState<State>('loading');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') return setState('invalid');
      // Lien Supabase : #access_token=…&refresh_token=…&type=recovery  (ou ?token_hash=…&type=recovery)
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const query = new URLSearchParams(window.location.search);
      try {
        if (hash.get('access_token') && hash.get('refresh_token')) {
          const { error: e } = await supabase.auth.setSession({ access_token: hash.get('access_token')!, refresh_token: hash.get('refresh_token')! });
          if (e) throw e;
        } else if (query.get('token_hash')) {
          const { error: e } = await supabase.auth.verifyOtp({ token_hash: query.get('token_hash')!, type: 'recovery' });
          if (e) throw e;
        } else if (!(await supabase.auth.getSession()).data.session) {
          return setState('invalid');
        }
        window.history.replaceState(null, '', '/reset-password'); // retire le jeton de l'adresse
        setState('ready');
      } catch {
        setState('invalid');
      }
    })();
  }, []);

  async function save() {
    setError('');
    if (password.length < 6) return setError('Au moins 6 caractères.');
    if (password !== confirm) return setError('Les deux mots de passe ne correspondent pas.');
    setBusy(true);
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) return setError(errorMessage(e));
    setState('done');
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ alignItems: 'center', gap: space.md, marginTop: 60, marginBottom: space.lg }}>
        <Image source={require('../../assets/logo-mark.png')} style={{ width: 56, height: 55 }} contentFit="contain" accessibilityLabel="Relio" />
        <Text style={{ fontFamily: display, fontSize: 30, color: c.text, textAlign: 'center' }}>
          {state === 'done' ? 'Mot de passe modifié' : 'Nouveau mot de passe'}
        </Text>
        <View style={{ width: 32, height: 1.5, backgroundColor: c.gold }} />
      </View>
      {state === 'loading' ? <Body muted style={{ textAlign: 'center' }}>Vérification du lien…</Body> : null}
      {state === 'invalid' ? (
        <>
          <Body muted style={{ textAlign: 'center' }}>Ce lien n'est plus valable. Redemandez un e-mail depuis « Se connecter › Mot de passe oublié ? ».</Body>
          <Button title="Se connecter" onPress={() => router.replace('/auth')} />
        </>
      ) : null}
      {state === 'ready' ? (
        <>
          <Input label="Nouveau mot de passe" value={password} onChangeText={setPassword} secureTextEntry textContentType="newPassword" autoFocus />
          <Input label="Confirmer le mot de passe" value={confirm} onChangeText={setConfirm} secureTextEntry textContentType="newPassword" onSubmitEditing={save} />
          {error ? <Text style={{ color: c.danger }}>{error}</Text> : null}
          <Button title="Enregistrer" onPress={save} loading={busy} disabled={!password || !confirm} />
        </>
      ) : null}
      {state === 'done' ? (
        <>
          <Body muted style={{ textAlign: 'center' }}>Vous pouvez maintenant vous connecter avec ce mot de passe, sur le site comme dans l'app iPhone.</Body>
          <Button title="Continuer" onPress={() => router.replace('/')} />
        </>
      ) : null}
    </Screen>
  );
}
