// Retour de connexion Google / Apple (web) : ouvre la session puis renvoie à l'accueil.
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Body, Screen } from '../components/ui';
import { sessionFromUrl } from '../lib/socialAuth';
import { errorMessage } from '../lib/supabase';

export default function AuthCallback() {
  const [state, setState] = useState<'wait' | 'done' | string>(Platform.OS === 'web' ? 'wait' : 'done');
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    sessionFromUrl(window.location.href).then(() => setState('done')).catch((e) => setState(errorMessage(e)));
  }, []);
  if (state === 'done') return <Redirect href="/" />;
  return <Screen><Body muted style={{ textAlign: 'center', marginTop: 80 }}>{state === 'wait' ? 'Connexion en cours…' : state}</Body></Screen>;
}
