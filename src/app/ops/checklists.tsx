import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { ListEditor } from '../../components/ListEditor';
import { Badge, Body, Button, Card, Chip, Empty, Input, Screen } from '../../components/ui';
import { FREQUENCIES, fmtDateTime, periodStart, type Checklist, type ChecklistCheck, type Frequency } from '../../lib/ops';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

const TEMPLATES: { title: string; frequency: Frequency; items: string[] }[] = [
  { title: 'Ouverture', frequency: 'quotidienne', items: ['Allumer les fours et vitrines', 'Relever les températures', 'Vérifier les DLC', 'Mise en place du comptoir'] },
  { title: 'Fermeture', frequency: 'quotidienne', items: ['Nettoyer les plans de travail', 'Laver les sols', 'Filmer et dater les préparations', 'Sortir les poubelles', 'Éteindre les équipements', 'Fermer à clé'] },
  { title: 'Plan de nettoyage hebdomadaire', frequency: 'hebdomadaire', items: ['Dégivrer et nettoyer les frigos', 'Nettoyer les hottes et filtres', 'Désinfecter les poignées et interrupteurs', 'Nettoyer les réserves'] },
];

export default function Checklists() {
  const { company, can, memberName } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const uid = session!.user.id;
  const manage = can('ops_manage');
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [freq, setFreq] = useState<Frequency>('quotidienne');
  const [items, setItems] = useState<{ t: string }[]>([{ t: '' }]);

  const { data } = useLive(async () => {
    const [l, k] = await Promise.all([
      supabase.from('checklists').select('*').eq('company_id', company!.id).order('created_at'),
      supabase.from('checklist_checks').select('*').eq('company_id', company!.id).gte('period', periodStart('mensuelle')),
    ]);
    return { lists: (l.data ?? []) as Checklist[], checks: (k.data ?? []) as ChecklistCheck[] };
  }, ['checklists', 'checklist_checks'], company?.id);

  async function create(t = { title, frequency: freq, items: items.map((i) => i.t) }) {
    const clean = t.items.map((i) => i.trim()).filter(Boolean);
    const { error } = await supabase.from('checklists').insert({ company_id: company!.id, title: t.title.trim(), frequency: t.frequency, items: clean });
    if (error) return Alert.alert('Erreur', errorMessage(error));
    setEditing(false); setTitle(''); setItems([{ t: '' }]);
  }

  async function toggle(l: Checklist, i: number, check?: ChecklistCheck) {
    const res = check
      ? await supabase.from('checklist_checks').delete().eq('id', check.id)
      : await supabase.from('checklist_checks').insert({ company_id: company!.id, checklist_id: l.id, period: periodStart(l.frequency), item: i });
    if (res.error) Alert.alert('Erreur', errorMessage(res.error));
  }

  function remove(l: Checklist) {
    Alert.alert('Supprimer la check-list ?', l.title, [{ text: 'Annuler', style: 'cancel' }, {
      text: 'Supprimer', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('checklists').delete().eq('id', l.id);
        if (error) Alert.alert('Erreur', errorMessage(error));
      },
    }]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Check-lists' }} />
      {!data?.lists.length && !editing ? <Empty icon="checkbox-outline" text={manage ? 'Créez vos check-lists : ouverture, fermeture, plan de nettoyage…' : 'Aucune check-list pour le moment.'} /> : null}
      {data?.lists.map((l) => {
        const p = periodStart(l.frequency);
        const checks = data.checks.filter((k) => k.checklist_id === l.id && k.period === p);
        const done = checks.length >= l.items.length;
        const isOpen = open === l.id;
        return (
          <Card key={l.id} style={{ gap: 10 }} onPress={() => setOpen(isOpen ? null : l.id)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Body style={{ fontWeight: '600', fontSize: 17 }}>{l.title}</Body>
                <Body muted style={{ fontSize: 13 }}>{FREQUENCIES.find((f) => f.key === l.frequency)?.label}</Body>
              </View>
              <Badge label={done ? 'Terminée' : `${checks.length}/${l.items.length}`} color={done ? c.success : c.gold} />
            </View>
            {isOpen ? (
              <>
                {l.items.map((it, i) => {
                  const k = checks.find((x) => x.item === i);
                  const locked = k && k.user_id !== uid && !manage;
                  return (
                    <Pressable key={i} disabled={!!locked} onPress={() => toggle(l, i, k)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 6 }}>
                      <Ionicons name={k ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={k ? c.success : c.muted} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontSize: 16, textDecorationLine: k ? 'line-through' : 'none' }}>{it}</Text>
                        {k ? <Text style={{ color: c.muted, fontSize: 12 }}>{memberName(k.user_id)} · {fmtDateTime(k.created_at)}</Text> : null}
                      </View>
                    </Pressable>
                  );
                })}
                {manage ? <Button variant="ghost" title="Supprimer la check-list" onPress={() => remove(l)} /> : null}
              </>
            ) : null}
          </Card>
        );
      })}
      {manage ? (editing ? (
        <Card style={{ gap: 10 }}>
          <Input label="Titre" placeholder="Fermeture, Plan de nettoyage…" value={title} onChangeText={setTitle} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FREQUENCIES.map((f) => <Chip key={f.key} label={f.label} active={freq === f.key} onPress={() => setFreq(f.key)} />)}
          </View>
          <ListEditor addLabel="Ajouter un point" items={items} onChange={setItems} empty={{ t: '' }} columns={[{ key: 't', placeholder: 'Point à vérifier' }]} />
          <Button title="Créer la check-list" onPress={() => create()} disabled={!title.trim() || !items.some((i) => i.t.trim())} />
          <Button variant="ghost" title="Annuler" onPress={() => setEditing(false)} />
        </Card>
      ) : (
        <>
          <Button variant="secondary" icon="add" title="Nouvelle check-list" onPress={() => setEditing(true)} />
          {!data?.lists.length ? TEMPLATES.map((t) => (
            <Button key={t.title} variant="ghost" icon="sparkles-outline" title={`Modèle : ${t.title}`} onPress={() => create(t)} />
          )) : null}
        </>
      )) : null}
    </Screen>
  );
}
