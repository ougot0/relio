import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Body, Card, Chip, Screen } from '../components/ui';
import { applyPerson, detectPeople, suggestPeople, type Person } from '../lib/mentions';
import { addDays, isoDate, monday } from '../lib/ops';
import { errorMessage, supabase } from '../lib/supabase';
import { useLive } from '../lib/useLive';
import { useAuth } from '../providers/AuthProvider';
import { useCompany } from '../providers/CompanyProvider';
import { radius, useColors } from '../theme';

interface ProgramItem { id: string; day: string; text: string; assignees: string[]; done: boolean; done_by: string | null; created_by: string | null; created_at: string }

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

/** Programme du jour : on écrit librement ce qu'il y a à faire ; en tapant le début d'un prénom, Relio propose les membres. */
export default function Program() {
  const { company, members, memberName, can } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const uid = session?.user.id;
  const tomorrow = addDays(new Date(), 1);
  const [week, setWeek] = useState(() => Math.round((monday(tomorrow).getTime() - monday(new Date()).getTime()) / 6048e5));
  const [sel, setSel] = useState(() => (tomorrow.getDay() + 6) % 7);
  const [text, setText] = useState('');
  const [mine, setMine] = useState(false);
  const start = useMemo(() => monday(new Date(), week), [week]);
  const days = useMemo(() => DAYS.map((_, i) => addDays(start, i)), [start]);
  const iso = isoDate(days[sel]);
  const todayIso = isoDate(new Date());
  const people: Person[] = members.map((m) => ({ id: m.user_id, first: m.profile.first_name, last: m.profile.last_name }));
  const suggestions = suggestPeople(text, people);

  const { data } = useLive(async () => {
    const { data } = await supabase.from('program_items').select('*').eq('company_id', company!.id)
      .gte('day', isoDate(days[0])).lte('day', isoDate(days[6])).order('created_at');
    return (data ?? []) as ProgramItem[];
  }, ['program_items'], company?.id, [start]);

  const all = (data ?? []).filter((i) => !mine || (uid && i.assignees.includes(uid)));
  const of = (d: Date) => all.filter((i) => i.day === isoDate(d));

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
        <Pressable onPress={() => setWeek(week - 1)} hitSlop={12} accessibilityLabel="Semaine précédente"><Ionicons name="chevron-back" size={24} color={c.text} /></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Body style={{ fontWeight: '600', fontSize: 17 }}>{week === 0 ? 'Cette semaine' : week === 1 ? 'Semaine prochaine' : week === -1 ? 'Semaine dernière' : 'Semaine'}</Body>
          <Body muted style={{ fontSize: 13 }}>du {days[0].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} au {days[6].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</Body>
        </View>
        <Pressable onPress={() => setWeek(week + 1)} hitSlop={12} accessibilityLabel="Semaine suivante"><Ionicons name="chevron-forward" size={24} color={c.text} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {days.map((d, i) => {
          const active = i === sel;
          const n = of(d).filter((x) => !x.done).length;
          return (
            <Pressable key={i} onPress={() => setSel(i)} accessibilityLabel={DAYS[i]}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, backgroundColor: active ? c.accent : c.card, borderWidth: isoDate(d) === todayIso && !active ? 1 : 0, borderColor: c.gold }}>
              <Text style={{ fontSize: 12, color: active ? c.accentText : c.muted, fontWeight: '600' }}>{DAYS[i].slice(0, 3)}</Text>
              <Text style={{ fontSize: 17, color: active ? c.accentText : c.text, fontWeight: '700' }}>{d.getDate()}</Text>
              <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 2, backgroundColor: n ? (active ? c.accentText : c.gold) : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Moi" active={mine} onPress={() => setMine(!mine)} />
      </View>

      <Card style={{ gap: 10, padding: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput value={text} onChangeText={setText} onSubmitEditing={add} returnKeyType="done" blurOnSubmit={false}
            placeholder={`Ajouter pour ${DAYS[sel].toLowerCase()}… ex. Crémeux passion Yotam`} placeholderTextColor={c.muted}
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

      {days.map((d, di) => {
        const items = of(d);
        const active = di === sel;
        return (
          <View key={di} style={{ gap: 8 }}>
            <Pressable onPress={() => setSel(di)} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase', color: active ? c.gold : c.muted }}>{DAYS[di]} {d.getDate()}</Text>
              {isoDate(d) === todayIso ? <Text style={{ fontSize: 12, color: c.gold }}>aujourd'hui</Text> : null}
              {items.length ? <Text style={{ fontSize: 12, color: c.muted }}>{items.filter((x) => x.done).length}/{items.length}</Text> : null}
            </Pressable>
            {!items.length ? <Body muted style={{ fontSize: 14 }}>{active ? 'Rien de prévu : écrivez ci-dessus.' : '—'}</Body> : items.map((i) => (
              <Card key={i.id} onPress={() => options(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
                <Pressable onPress={() => toggle(i)} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: i.done }}>
                  <Ionicons name={i.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={i.done ? c.success : c.muted} />
                </Pressable>
                <Text style={{ flex: 1, fontSize: 16, color: i.done ? c.muted : c.text, textDecorationLine: i.done ? 'line-through' : 'none' }}>{rich(i)}</Text>
              </Card>
            ))}
          </View>
        );
      })}
    </Screen>
  );
}
