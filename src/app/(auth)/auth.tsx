import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView } from 'react-native';
import { Body, Button, Input, Screen, Title } from '../../components/ui';
import { errorMessage, supabase } from '../../lib/supabase';

export default function Auth() {
  const { mode } = useLocalSearchParams<{ mode: 'company' | 'employee' }>();
  const [signUp, setSignUp] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await AsyncStorage.setItem('relio.intent', mode ?? 'employee');
      const creds = { email: email.trim().toLowerCase(), password };
      const { data, error } = signUp ? await supabase.auth.signUp({ ...creds, options: process.env.EXPO_PUBLIC_WEB_URL ? { emailRedirectTo: `${process.env.EXPO_PUBLIC_WEB_URL}/confirmed` } : undefined }) : await supabase.auth.signInWithPassword(creds);
      if (error) throw error;
      if (signUp && !data.session) Alert.alert('Vérifiez vos e-mails', 'Un lien de confirmation vous a été envoyé.');
    } catch (e) {
      Alert.alert('Erreur', errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen>
        <Title sub={mode === 'company' ? 'Espace entreprise' : 'Espace employé'}>{signUp ? 'Créer un compte' : 'Se connecter'}</Title>
        <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
        <Input label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry textContentType={signUp ? 'newPassword' : 'password'} />
        <Button title={signUp ? 'Créer mon compte' : 'Se connecter'} onPress={submit} loading={busy} disabled={!email || password.length < 6} />
        <Button variant="ghost" title={signUp ? "J'ai déjà un compte" : 'Créer un compte'} onPress={() => setSignUp(!signUp)} />
        <Body muted style={{ fontSize: 13, textAlign: 'center' }}>
          Vos données sont stockées dans un espace privé, isolé de celui des autres entreprises.
        </Body>
      </Screen>
    </KeyboardAvoidingView>
  );
}
