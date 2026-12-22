import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, Text } from 'react-native';
import { SocialButtons } from '../../components/SocialButtons';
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

  async function forgot() {
    const target = email.trim().toLowerCase();
    if (!target.includes('@')) return Alert.alert('Mot de passe oublié', 'Saisissez d\'abord votre e-mail ci-dessus.');
    const site = process.env.EXPO_PUBLIC_WEB_URL || (Platform.OS === 'web' ? window.location.origin : 'https://relio.expo.app');
    const { error } = await supabase.auth.resetPasswordForEmail(target, { redirectTo: `${site}/reset-password` });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    Alert.alert('E-mail envoyé', `Si un compte existe pour ${target}, vous allez recevoir un lien pour choisir un nouveau mot de passe.`);
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen>
        <Title sub={mode === 'company' ? 'Espace entreprise' : 'Espace employé'}>{signUp ? 'Créer un compte' : 'Se connecter'}</Title>
        <SocialButtons before={() => AsyncStorage.setItem('relio.intent', mode ?? 'employee')} />
        <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
        <Input label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry textContentType={signUp ? 'newPassword' : 'password'} />
        <Button title={signUp ? 'Créer mon compte' : 'Se connecter'} onPress={submit} loading={busy} disabled={!email || password.length < 6} />
        <Button variant="ghost" title={signUp ? "J'ai déjà un compte" : 'Créer un compte'} onPress={() => setSignUp(!signUp)} />
        {!signUp ? <Button variant="ghost" title="Mot de passe oublié ?" onPress={forgot} /> : null}
        <Pressable onPress={() => router.push('/privacy')} accessibilityRole="link">
          <Body muted style={{ fontSize: 13, textAlign: 'center' }}>
            En continuant, vous acceptez les règles d'utilisation : aucun contenu offensant ou abusif n'est toléré. <Text style={{ textDecorationLine: 'underline' }}>Lire les règles</Text>
          </Body>
        </Pressable>
        <Body muted style={{ fontSize: 13, textAlign: 'center' }}>
          Vos données sont stockées dans un espace privé, isolé de celui des autres entreprises.
        </Body>
      </Screen>
    </KeyboardAvoidingView>
  );
}
