import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { emojiGroupsFor, suggestIcon } from '../lib/emoji';
import { isPastryIcon, PASTRY_GROUPS, pastryIcon } from '../lib/pastryIcons';
import { useCompany } from '../providers/CompanyProvider';
import { display, useColors } from '../theme';
import { familiesOf, hasFood } from '../trades';

/** Affiche un emoji ou une icône pâtisserie Relio (« rl:<id> »). */
export function Glyph({ value, size }: { value: string; size: number }) {
  if (isPastryIcon(value)) {
    const i = pastryIcon(value);
    return i ? <SvgXml xml={i.svg} width={size} height={size} /> : null;
  }
  return <Text style={{ fontSize: size * 0.82, lineHeight: size * 1.05 }}>{value}</Text>;
}

/** Pastille emoji d'un produit / d'une fiche : emoji choisi, sinon suggéré d'après le nom. */
export function ProductEmoji({ emoji, name, size = 40, fallback }: { emoji?: string | null; name: string; size?: number; fallback?: string }) {
  const c = useColors();
  const e = emoji || suggestIcon(name) || fallback;
  if (!e) return null;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3.2, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph value={e} size={size * 0.72} />
    </View>
  );
}

/** Sélecteur d'emoji (bibliothèque intégrée, plus de 350 emojis couleur, triés selon les métiers). */
export function EmojiPicker({ value, name, onChange }: { value: string; name: string; onChange: (e: string) => void }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const auto = suggestIcon(name);
  const trades = useCompany().company?.trades ?? [];
  const groups = emojiGroupsFor(familiesOf(trades));
  const pastryFirst = !trades.length || hasFood(trades);
  const pastry = PASTRY_GROUPS.map((g) => (
              <View key={g.label} style={{ gap: 8 }}>
                <Text style={{ color: c.muted, fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 }}>{g.label} · Relio</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {g.items.map((i) => {
                    const v = `rl:${i.id}`;
                    return (
                      <Pressable key={i.id} onPress={() => { onChange(v); setOpen(false); }} accessibilityLabel={i.label}
                        style={{ width: 56, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: value === v ? c.accent + '33' : c.card, borderWidth: 1, borderColor: value === v ? c.accent : c.border }}>
                        <SvgXml xml={i.svg} width={42} height={42} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ));
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityLabel="Choisir un emoji"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
          {value || auto ? <Glyph value={(value || auto)!} size={34} /> : <Text style={{ fontSize: 26, color: c.muted }}>＋</Text>}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontWeight: '600' }}>Emoji</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>{value ? 'Touchez pour changer' : auto ? 'Choisi automatiquement d\'après le nom' : 'Touchez pour choisir'}</Text>
        </View>
      </Pressable>
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: c.bg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 }}>
            <Text style={{ color: c.text, fontSize: 22, fontFamily: display }}>Choisir un emoji</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={10}><Text style={{ color: c.accent, fontSize: 16, fontWeight: '600' }}>OK</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 14 }}>
            <Pressable onPress={() => { onChange(''); setOpen(false); }}
              style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: !value ? c.accent : c.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ color: c.text }}>Automatique (d'après le nom)</Text>{auto ? <Glyph value={auto} size={26} /> : null}
              </View>
            </Pressable>
            {pastryFirst ? pastry : null}
            {groups.map((g) => (
              <View key={g.label} style={{ gap: 8 }}>
                <Text style={{ color: c.muted, fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 }}>{g.label}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {g.items.map((e) => (
                    <Pressable key={e} onPress={() => { onChange(e); setOpen(false); }} accessibilityLabel={e}
                      style={{ width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: value === e ? c.accent + '33' : c.card, borderWidth: 1, borderColor: value === e ? c.accent : c.border }}>
                      <Text style={{ fontSize: 28 }}>{e}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
            {pastryFirst ? null : pastry}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
