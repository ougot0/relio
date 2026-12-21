import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { scaleQuantity } from '../lib/ops';
import { fmtEuro, ingredientCost, matchStock, parseNum, type StockItem } from '../lib/stock';
import { useColors } from '../theme';
import type { LibraryContent } from '../types';
import { FileLink, RemoteImage } from './Attachments';
import { Body, Card, Chip, Label } from './ui';

const FACTORS = [0.5, 1, 2, 3];

/** Lien cliquable pour certains champs : adresse → Plans, téléphone → appel. */
function fieldLink(k: string, v: string): string | null {
  const key = k.toLowerCase();
  if (key.includes('adresse')) return Platform.OS === 'ios' ? `maps://?q=${encodeURIComponent(v)}` : `https://maps.google.com/?q=${encodeURIComponent(v)}`;
  const tel = v.replace(/[^+\d]/g, '');
  if ((key.includes('téléphone') || key.includes('tel')) && tel.length >= 6) return `tel:${tel}`;
  if (key.includes('mail') && v.includes('@')) return `mailto:${v.trim()}`;
  return null;
}

/** Affichage en lecture d'une fiche (utilisé aussi pour les anciennes versions). */
export function ItemView({ content, stock }: { content: LibraryContent; stock?: Pick<StockItem, 'name' | 'unit' | 'price'>[] }) {
  const c = useColors();
  const [done, setDone] = useState<Record<number, boolean>>({});
  const [factor, setFactor] = useState(1);
  const costs = (content.ingredients ?? []).map((i) => {
    const q = parseNum(i.qty);
    return stock?.length && q != null ? ingredientCost(String(q * factor), i.unit, matchStock(i.name, stock)) : null;
  });
  const priced = costs.filter((x): x is number => x != null);
  const total = priced.reduce((s, x) => s + x, 0);
  return (
    <>
      {content.text ? <Card><Body>{content.text}</Body></Card> : null}
      {content.fields && Object.keys(content.fields).length ? (
        <Card style={{ gap: 8 }}>
          {Object.entries(content.fields).filter(([, v]) => v).map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Text style={{ color: c.muted }}>{k}</Text>{fieldLink(k, v) ? (
                <Text onPress={() => Linking.openURL(fieldLink(k, v)!)} style={{ color: c.accent, flexShrink: 1, textAlign: 'right', textDecorationLine: 'underline' }}>{v}</Text>
              ) : <Text style={{ color: c.text, flexShrink: 1, textAlign: 'right' }}>{v}</Text>}
            </View>
          ))}
        </Card>
      ) : null}
      {content.ingredients?.length ? (
        <>
          <Label>Quantités</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FACTORS.map((f) => <Chip key={f} label={`×${String(f).replace('.', ',')}`} active={factor === f} onPress={() => setFactor(f)} />)}
          </View>
          <Card style={{ gap: 8 }}>
            {content.ingredients.map((i, k) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: c.text }}>{i.name}</Text>
                <Text style={{ color: c.text, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                  {scaleQuantity(i.qty, factor)} {i.unit}{costs[k] != null ? <Text style={{ color: c.muted, fontWeight: '400' }}>  ·  {fmtEuro(costs[k]!)}</Text> : null}
                </Text>
              </View>
            ))}
          {priced.length ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 }}>
                <Text style={{ color: c.muted }}>Coût de revient estimé{priced.length < costs.length ? ` (${priced.length}/${costs.length} ingrédients)` : ''}</Text>
                <Text style={{ color: c.text, fontWeight: '700' }}>{fmtEuro(total)}</Text>
              </View>
            ) : null}
          </Card>
        </>
      ) : null}
      {content.allergens?.length ? (
        <>
          <Label>Allergènes</Label>
          <Card style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {content.allergens.map((a) => (
              <View key={a} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: c.danger }}>
                <Ionicons name="warning-outline" size={13} color={c.danger} /><Text style={{ color: c.danger, fontSize: 13, fontWeight: '600' }}>{a}</Text>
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
