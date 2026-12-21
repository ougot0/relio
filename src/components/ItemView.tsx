import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useColors } from '../theme';
import type { LibraryContent } from '../types';
import { FileLink, RemoteImage } from './Attachments';
import { Body, Card, Label } from './ui';

/** Affichage en lecture d'une fiche (utilisé aussi pour les anciennes versions). */
export function ItemView({ content }: { content: LibraryContent }) {
  const c = useColors();
  const [done, setDone] = useState<Record<number, boolean>>({});
  return (
    <>
      {content.text ? <Card><Body>{content.text}</Body></Card> : null}
      {content.fields && Object.keys(content.fields).length ? (
        <Card style={{ gap: 8 }}>
          {Object.entries(content.fields).filter(([, v]) => v).map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Text style={{ color: c.muted }}>{k}</Text><Text style={{ color: c.text, flexShrink: 1, textAlign: 'right' }}>{v}</Text>
            </View>
          ))}
        </Card>
      ) : null}
      {content.ingredients?.length ? (
        <>
          <Label>Quantités</Label>
          <Card style={{ gap: 8 }}>
            {content.ingredients.map((i, k) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: c.text }}>{i.name}</Text>
                <Text style={{ color: c.text, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{i.qty} {i.unit}</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}
      {content.steps?.length ? (
        <>
          <Label>Étapes</Label>
          {content.steps.map((s, k) => (
            <Card key={k} style={{ flexDirection: 'row', gap: 12 }}>
              <Text style={{ color: c.accent, fontWeight: '700', fontSize: 16 }}>{k + 1}</Text>
              <Body style={{ flex: 1 }}>{s}</Body>
            </Card>
          ))}
        </>
      ) : null}
      {content.checklist?.length ? (
        <>
          <Label>Check-list</Label>
          <Card style={{ gap: 12 }}>
            {content.checklist.map((i, k) => (
              <Pressable key={k} onPress={() => setDone({ ...done, [k]: !done[k] })} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                <Ionicons name={done[k] ? 'checkbox' : 'square-outline'} size={22} color={done[k] ? c.success : c.muted} />
                <Text style={{ color: c.text, fontSize: 16, textDecorationLine: done[k] ? 'line-through' : 'none' }}>{i.label}</Text>
              </Pressable>
            ))}
          </Card>
        </>
      ) : null}
      {content.photos?.length ? (
        <>
          <Label>Photos</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {content.photos.map((p) => <RemoteImage key={p} path={p} size={160} />)}
          </View>
        </>
      ) : null}
      {content.attachments?.length ? (
        <>
          <Label>Documents</Label>
          {content.attachments.map((a) => <FileLink key={a.path} path={a.path} name={a.name} />)}
        </>
      ) : null}
    </>
  );
}
