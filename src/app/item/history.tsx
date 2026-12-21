import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { ItemView } from '../../components/ItemView';
import { Badge, Body, Button, Card, Label, Screen } from '../../components/ui';
import { diffVersions } from '../../lib/diff';
import { errorMessage, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/useLive';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';
import type { LibraryVersion } from '../../types';

export default function History() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { company, can, memberName } = useCompany();
  const c = useColors();
  const [open, setOpen] = useState<string | null>(null);
  const [full, setFull] = useState<string | null>(null);
  const { data } = useLive(async () => {
    const { data } = await supabase.from('library_versions').select('*').eq('item_id', id).order('version', { ascending: false });
    return (data ?? []) as LibraryVersion[];
  }, ['library_items'], company?.id, [id]);
  const versions = data ?? [];

  function restore(v: LibraryVersion) {
    Alert.alert(`Restaurer la version ${v.version} ?`, 'Une nouvelle version sera créée ; rien n\'est perdu.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Restaurer', onPress: async () => {
        const { error } = await supabase.rpc('restore_library_version', { p_version: v.id });
        if (error) Alert.alert('Erreur', errorMessage(error));
      } },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Historique des versions' }} />
      {versions.map((v, i) => {
        const prev = versions[i + 1] ?? null;
        const changes = diffVersions(prev, v);
        const expanded = open === v.id;
        return (
          <Card key={v.id} onPress={() => setOpen(expanded ? null : v.id)} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontWeight: '700', color: c.text, fontSize: 16 }}>Version {v.version}</Text>
              {i === 0 ? <Badge label="Actuelle" color={c.success} /> : null}
              {v.important ? <Badge label="Importante" color={c.warning} /> : null}
            </View>
            <Body muted style={{ fontSize: 14 }}>
              {memberName(v.edited_by)} · {new Date(v.created_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
            </Body>
            {v.note ? <Body style={{ fontStyle: 'italic' }}>« {v.note} »</Body> : null}
            <Body muted style={{ fontSize: 14 }}>
              {prev ? (changes.length ? `Modifié : ${changes.map((x) => x.field).join(', ')}` : 'Aucun changement de contenu') : 'Création de la fiche'}
            </Body>
            {expanded ? (
              <>
                {prev ? changes.map((ch) => (
                  <View key={ch.field} style={{ gap: 4 }}>
                    <Label>{ch.field}</Label>
                    <View style={{ backgroundColor: c.danger + '18', borderRadius: 8, padding: 8 }}>
                      <Text style={{ color: c.text }}>− {ch.before}</Text>
                    </View>
                    <View style={{ backgroundColor: c.success + '18', borderRadius: 8, padding: 8 }}>
                      <Text style={{ color: c.text }}>+ {ch.after}</Text>
                    </View>
                  </View>
                )) : null}
                <Button variant="ghost" title={full === v.id ? 'Masquer la fiche' : 'Voir la fiche complète'} onPress={() => setFull(full === v.id ? null : v.id)} />
                {full === v.id ? <><Body style={{ fontWeight: '700' }}>{v.title}</Body><ItemView content={v.content} /></> : null}
                {i > 0 && can('library_restore') ? <Button variant="secondary" icon="refresh" title="Restaurer cette version" onPress={() => restore(v)} /> : null}
              </>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
