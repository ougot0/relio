import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, Row, Screen, Title } from '../../components/ui';
import { useAuth } from '../../providers/AuthProvider';

export default function OnboardingChoice() {
  const { signOut } = useAuth();
  const [intent, setIntent] = useState<string | null>(null);
  useEffect(() => { AsyncStorage.getItem('relio.intent').then(setIntent); }, []);
  const company = <Row icon="business-outline" title="Créer mon entreprise" subtitle="Nom, logo et métiers" onPress={() => router.push('/onboarding/company')} />;
  const join = <Row icon="key-outline" title="Rejoindre mon entreprise" subtitle="Avec le code reçu de votre dirigeant" onPress={() => router.push('/onboarding/join')} />;
  return (
    <Screen>
      <Title sub="Vous n'appartenez encore à aucune entreprise.">Bienvenue</Title>
      {intent === 'company' ? <>{company}{join}</> : <>{join}{company}</>}
      <Button variant="ghost" title="Se déconnecter" onPress={signOut} />
    </Screen>
  );
}
