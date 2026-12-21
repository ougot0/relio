import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { uploadFile } from '../lib/files';
import { pickDocument } from '../lib/pickers';
import { errorMessage } from '../lib/supabase';
import { PRIORITY } from '../lib/taskMeta';
import { useAuth } from '../providers/AuthProvider';
import { useCompany } from '../providers/CompanyProvider';
import { useColors } from '../theme';
import type { Attachment, Task, TaskPriority } from '../types';
import { FileLink } from './Attachments';
import { Button, Card, Chip, Input, Label } from './ui';

export type TaskDraft = Pick<Task, 'title' | 'description' | 'priority' | 'due_at' | 'assignee_id' | 'attachments'>;

export function TaskForm({ initial, onSubmit, submitLabel }: { initial?: Partial<TaskDraft>; onSubmit: (d: TaskDraft) => Promise<void>; submitLabel: string }) {
  const { company, members, can } = useCompany();
  const { session } = useAuth();
  const c = useColors();
  const [d, setD] = useState<TaskDraft>({
    title: '', description: '', priority: 'normale', due_at: null, assignee_id: null, attachments: [], ...initial,
  });
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<TaskDraft>) => setD((x) => ({ ...x, ...p }));
  const canAssignOthers = can('tasks_manage');
  const assignable = canAssignOthers ? members : members.filter((m) => m.user_id === session?.user.id);

  async function addFile() {
    const f = await pickDocument();
    if (!f) return;
    try {
      const path = await uploadFile('company-files', `${company!.id}/tasks`, f.uri, f.name, f.mime);
      set({ attachments: [...d.attachments, { path, name: f.name, mime: f.mime } as Attachment] });
    } catch (e) { Alert.alert('Erreur', errorMessage(e)); }
  }

  async function submit() {
    setBusy(true);
    try { await onSubmit({ ...d, title: d.title.trim() }); }
    catch (e) { Alert.alert('Erreur', errorMessage(e)); }
    finally { setBusy(false); }
  }

  return (
    <>
      <Input label="Titre" value={d.title} onChangeText={(title) => set({ title })} placeholder="Ex. Préparer la pâte feuilletée" />
      <Input label="Description" value={d.description} onChangeText={(description) => set({ description })} multiline />
      <Label>Priorité</Label>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {(Object.keys(PRIORITY) as TaskPriority[]).map((p) => (
          <Chip key={p} label={PRIORITY[p].label} color={PRIORITY[p].color} active={d.priority === p} onPress={() => set({ priority: p })} />
        ))}
      </View>
      <Label>Responsable</Label>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip label="Personne" active={!d.assignee_id} onPress={() => set({ assignee_id: null })} />
        {assignable.map((m) => (
          <Chip key={m.user_id} label={`${m.profile.first_name} ${m.profile.last_name}`.trim() || 'Sans nom'}
            active={d.assignee_id === m.user_id} onPress={() => set({ assignee_id: m.user_id })} />
        ))}
      </View>
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, color: c.text, fontSize: 16 }}>Échéance</Text>
          <Switch value={Boolean(d.due_at)} onValueChange={(on) => set({ due_at: on ? new Date(Date.now() + 86_400_000).toISOString() : null })} />
        </View>
        {d.due_at ? (
          <DateTimePicker value={new Date(d.due_at)} mode="datetime" locale="fr-FR" minuteInterval={5}
            onChange={(_e, date) => date && set({ due_at: date.toISOString() })} />
        ) : null}
      </Card>
      <Label>Pièces jointes</Label>
      {d.attachments.map((a) => <FileLink key={a.path} path={a.path} name={a.name} />)}
      <Button variant="ghost" icon="attach" title="Ajouter une pièce jointe" onPress={addFile} />
      <Button title={submitLabel} onPress={submit} loading={busy} disabled={!d.title.trim()} />
    </>
  );
}
