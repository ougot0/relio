import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Chip, Label, Screen } from '../../components/ui';
import { PLANS, STATUS_LABELS, trialDaysLeft } from '../../lib/plans';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

export default function Subscription() {
  const { company, members } = useCompany();
  const c = useColors();
  const [yearly, setYearly] = useState(true);
  if (!company) return null;
  const left = trialDaysLeft(company.trial_ends_at);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Abonnement' }} />
      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: c.text }}>Forfait {PLANS.find((p) => p.id === company.plan)?.name ?? 'Essai'}</Text>
          <Badge label={STATUS_LABELS[company.subscription_status] ?? company.subscription_status} color={company.subscription_status === 'active' ? c.success : c.warning} />
        </View>
        {company.subscription_status === 'trialing' ? <Body muted>{left > 0 ? `${left} jour(s) d'essai restant(s)` : "Période d'essai terminée"}</Body> : null}
        <Body muted>{members.length} / {company.max_members} employés</Body>
      </Card>
      <Body muted style={{ fontSize: 14 }}>L'abonnement est payé par l'entreprise. Les employés n'ont rien à payer.</Body>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Mensuel" active={!yearly} onPress={() => setYearly(false)} />
        <Chip label="Annuel (2 mois offerts)" active={yearly} onPress={() => setYearly(true)} />
      </View>
      <Label>Forfaits</Label>
      {PLANS.map((p) => (
        <Card key={p.id} style={{ gap: 6, borderColor: company.plan === p.id ? c.accent : c.border, borderWidth: company.plan === p.id ? 2 : 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: c.text }}>{p.name}</Text>
            <Text style={{ fontSize: 17, fontWeight: '700', color: c.text }}>{yearly ? `${p.yearly} € / an` : `${p.monthly} € / mois`}</Text>
          </View>
          <Body muted>Jusqu'à {p.maxMembers} employés · toutes les fonctionnalités</Body>
        </Card>
      ))}
      <Button title="Choisir un forfait" onPress={() => Alert.alert('Bientôt disponible',
        "Le paiement via l'App Store sera activé dans une prochaine version. Aucun paiement n'est effectué pour le moment.")} />
    </Screen>
  );
}
