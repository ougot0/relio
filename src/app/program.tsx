import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Body, Card, Chip, Empty, Screen } from '../components/ui';
import { applyPerson, detectPeople, suggestPeople, type Person } from '../lib/mentions';
import { isoDate } from '../lib/ops';
import { errorMessage, supabase } from '../lib/supabase';
import { useLive } from '../lib/useLive';
import { useAuth } from '../providers/AuthProvider';
import { useCompany } from '../providers/CompanyProvider';
import { radius, useColors } from '../theme';

interface ProgramItem { id: string; day: string; text: string; assignees: string[]; done: boolean; done_by: string | null; created_by: string | null; created_at: string }

const dayTitle = (offset: number, d: Date) =>
  offset === 0 ? "Aujourd'hui" : offset === 1 ? 'Demain' : offset === -1 ? 'Hier'
    : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/** Programme du jour : on écrit librement ce qu'il y a à faire ; en tapant le début d'un prénom, Relio propose les membres. */
export default function Program() {
  const { company, members, memberName, can } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const uid = session?.user.id;
  const [offset, setOffset] = useState(1);
  const [text, setText] = useState('');
  const [mine, setMine] = useState(false);
  const day = useMemo(() => { const d = new Date(); d.setDate(d.getDate() + offset); return d; }, [offset]);
  const iso = isoDate(day);
  const people: Person[] = members.map((m) => ({ id: m.user_id, first: m.profile.first_name, last: m.profile.last_name }));
  const suggestions = suggestPeople(text, people);

  const { data } = useLive(async () => {
    const { data } = await supabase.from('program_items').select('*').eq('company_id', company!.id).eq('day', iso).order('created_at');
    return (data ?? []) as ProgramItem[];
  }, ['program_items'], company?.id, [iso]);

  const list = (data ?? []).filter((i) => !mine || (uid && i.assignees.includes(uid)));
  const done = (data ?? []).filter((i) => i.done).length;

  async function add() {
    const t = text.trim();
    if (!t) return;
    setText('');
    const { error } = await supabase.from('program_items').insert({ company_id: company!.id, day: iso, text: t, assignees: detectPeople(t, people) });
    if (error) { setText(t); Alert.alert('Erreur', errorMessage(error)); }
  }
  async function toggle(i: ProgramItem) {
    const { error } = await supabase.from('program_items').update({ done: !i.done }).eq('id', i.id);
    if (error) Alert.alert('Erreur', errorMessage(error));
  }
  function options(i: ProgramItem) {
    const canDelete = can('ops_manage') || i.created_by === uid;
    Alert.alert(i.text, `Ajouté par ${memberName(i.created_by)}${i.done ? ` · fait par ${memberName(i.done_by)}` : ''}`, [
      { text: 'Fermer', style: 'cancel' },
      { text: 'Reporter au lendemain', onPress: async () => {
        const n = new Date(`${i.day}T12:00:00`); n.setDate(n.getDate() + 1);
        const { error } = await supabase.from('program_items').update({ day: isoDate(n) }).eq('id', i.id);
        if (error) Alert.alert('Erreur', errorMessage(error));
      } },
      ...(canDelete ? [{ text: 'Supprimer', style: 'destructive' as const, onPress: async () => {
        const { error } = await supabase.from('program_items').delete().eq('id', i.id);
        if (error) Alert.alert('Erreur', errorMessage(error));
      } }] : []),
    ]);
  }

  /** Met en valeur les prénoms des membres cités. */
  function rich(i: ProgramItem) {
    const names = new Set(i.assignees.map((a) => members.find((m) => m.user_id === a)?.profile.first_name.toLowerCase()).filter(Boolean));
    return i.text.split(/(\s+)/).map((w, k) => names.has(w.replace(/[.,;:!?]$/, '').toLowerCase())
      ? <Text key={k} style={{ color: c.gold, fontWeight: '700' }}>{w}</Text> : <Text key={k}>{w}</Text>);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Programme' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => setOffset(offset - 1)} hitSlop={12} accessibilityLabel="Jour précédent"><Ionicons name="chevron-back" size={24} color={c.text} /></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Body style={{ fontWeight: '600', fontSize: 18, textTransform: 'capitalize' }}>{dayTitle(offset, day)}</Body>
          <Body muted style={{ fontSize: 13 }}>{day.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}{data?.length ? ` · ${done}/${data.length} fait` : ''}</Body>
        </View>
        <Pressable onPress={() => setOffset(offset + 1)} hitSlop={12} accessibilityLabel="Jour suivant"><Ionicons name="chevron-forward" size={24} color={c.text} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Aujourd'hui" active={offset === 0} onPress={() => setOffset(0)} />
        <Chip label="Demain" active={offset === 1} onPress={() => setOffset(1)} />
        <Chip label="Moi" active={mine} onPress={() => setMine(!mine)} />
      </View>

      <Card style={{ gap: 10, padding: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput value={text} onChangeText={setText} onSubmitEditing={add} returnKeyType="done" blurOnSubmit={false}
            placeholder="ex. Crémeux passion Yotam" placeholderTextColor={c.muted}
            style={{ flex: 1, fontSize: 16, color: c.text, paddingVertical: 8 }} />
          <Pressable onPress={add} disabled={!text.trim()} accessibilityLabel="Ajouter"
            style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: text.trim() ? c.accent : c.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="add" size={22} color={text.trim() ? c.accentText : c.muted} />
          </Pressable>
        </View>
        {suggestions.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {suggestions.map((p) => (
              <Pressable key={p.id} onPress={() => setText(applyPerson(text, p))}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.lg, backgroundColor: c.soft }}>
                <Ionicons name="person-outline" size={14} color={c.gold} />
                <Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>{`${p.first} ${p.last}`.trim()}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </Card>

      {!list.length ? <Empty icon="list-outline" text={mine ? 'Rien pour vous ce jour-là.' : 'Rien de prévu. Écrivez ce qu\u2019il y a à faire ci-dessus.'} /> : list.map((i) => (
        <Card key={i.id} onPress={() => options(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
          <Pressable onPress={() => toggle(i)} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: i.done }}>
            <Ionicons name={i.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={i.done ? c.success : c.muted} />
          </Pressable>
          <Text style={{ flex: 1, fontSize: 16, color: i.done ? c.muted : c.text, textDecorationLine: i.done ? 'line-through' : 'none' }}>{rich(i)}</Text>
        </Card>
      ))}
    </Screen>
  );
}
