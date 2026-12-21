import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { FileLink } from '../../components/Attachments';
import { TaskForm } from '../../components/TaskForm';
import { Badge, Body, Card, Chip, Empty, HeaderButton, Label, Loading, Screen, Title } from '../../components/ui';
import { errorMessage, supabase } from '../../lib/supabase';
import { PRIORITY, STATUS } from '../../lib/taskMeta';
import { useLive } from '../../lib/useLive';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import type { Task, TaskStatus } from '../../types';

interface TaskEvent { id: number; actor_id: string | null; action: string; payload: Record<string, unknown>; created_at: string }

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { company, can, memberName } = useCompany();
  const { session } = useAuth();
  const [editing, setEditing] = useState(false);
  const { data, loading } = useLive(async () => {
    const [t, e] = await Promise.all([
      supabase.from('tasks').select('*').eq('id', id).maybeSingle(),
      supabase.from('task_events').select('*').eq('task_id', id).order('created_at', { ascending: false }),
    ]);
    return { task: t.data as Task | null, events: (e.data ?? []) as TaskEvent[] };
  }, ['tasks'], company?.id, [id]);

  if (loading) return <Loading />;
  const task = data?.task;
  if (!task) return <Screen><Empty icon="alert-circle-outline" text="Tâche introuvable." /></Screen>;
  const uid = session!.user.id;
  const mayEdit = can('tasks_manage') || task.assignee_id === uid || task.created_by === uid;

  async function update(p: Partial<Task>) {
    const { error } = await supabase.from('tasks').update(p).eq('id', id);
    if (error) Alert.alert('Erreur', errorMessage(error));
  }

  function describe(e: TaskEvent) {
    if (e.action === 'created') return 'a créé la tâche';
    const p = e.payload as Record<string, unknown[]>;
    const parts: string[] = [];
    if (p.status) parts.push(`statut : ${STATUS[p.status[1] as TaskStatus]}`);
    if (p.assignee_id) parts.push(`attribuée à ${p.assignee_id[1] ? memberName(p.assignee_id[1] as string) : 'personne'}`);
    if (p.priority) parts.push(`priorité : ${PRIORITY[p.priority[1] as Task['priority']].label}`);
    if (p.due_at) parts.push('échéance modifiée');
    if (p.content) parts.push('contenu modifié');
    return parts.join(', ');
  }

  if (editing) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Modifier la tâche' }} />
        <TaskForm initial={task} submitLabel="Enregistrer" onSubmit={async (d) => {
          const { error } = await supabase.from('tasks').update(d).eq('id', id);
          if (error) throw error;
          setEditing(false);
        }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', headerRight: mayEdit ? () => (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <HeaderButton icon="create-outline" label="Modifier" onPress={() => setEditing(true)} />
          <HeaderButton icon="trash-outline" label="Supprimer" onPress={() => Alert.alert('Supprimer la tâche ?', '', [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Supprimer', style: 'destructive', onPress: async () => { await supabase.from('tasks').delete().eq('id', id); router.back(); } },
          ])} />
        </View>
      ) : undefined }} />
      <Title>{task.title}</Title>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Badge label={PRIORITY[task.priority].label} color={PRIORITY[task.priority].color} />
      </View>
      {task.description ? <Card><Body>{task.description}</Body></Card> : null}
      <Card style={{ gap: 6 }}>
        <Body>Responsable : {task.assignee_id ? memberName(task.assignee_id) : 'non attribuée'}</Body>
        <Body>Échéance : {task.due_at ? new Date(task.due_at).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' }) : 'aucune'}</Body>
        <Body muted>Créée par {memberName(task.created_by)}</Body>
      </Card>
      <Label>Statut</Label>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(Object.keys(STATUS) as TaskStatus[]).map((s) => (
          <Chip key={s} label={STATUS[s]} active={task.status === s} onPress={mayEdit ? () => update({ status: s }) : undefined} />
        ))}
      </View>
      {!task.assignee_id ? <Chip label="Je m'en occupe" onPress={() => update({ assignee_id: uid })} /> : null}
      {task.attachments?.length ? <><Label>Pièces jointes</Label>{task.attachments.map((a) => <FileLink key={a.path} path={a.path} name={a.name} />)}</> : null}
      <Label>Historique</Label>
      {data!.events.map((e) => (
        <Body key={e.id} muted style={{ fontSize: 14 }}>
          {new Date(e.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} — {memberName(e.actor_id)} {describe(e)}
        </Body>
      ))}
    </Screen>
  );
}
