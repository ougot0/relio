import { useEffect, useState } from 'react';
import { isHovered } from '../lib/hover';
import { Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { closeDialog, subscribeDialogs, type DialogButton, type DialogRequest } from '../lib/dialog';
import { display, radius, useColors } from '../theme';

/** Affiche les fenêtres de lib/dialog sur le web (sur iPhone, les natives sont utilisées). */
export function DialogHost() {
  const [d, setD] = useState<DialogRequest | null>(null);
  const [value, setValue] = useState('');
  const c = useColors();

  useEffect(() => subscribeDialogs((x) => { setD(x); setValue(x?.prompt?.defaultValue ?? ''); }), []);

  const cancel = d?.buttons.find((b) => b.style === 'cancel');
  function press(b?: DialogButton) {
    closeDialog();
    b?.onPress?.(d?.prompt ? value : undefined);
  }

  useEffect(() => {
    if (!d || Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); press(cancel ?? (d.buttons.length === 1 ? d.buttons[0] : undefined)); }
      if (e.key === 'Enter' && !d.sheet) {
        e.preventDefault();
        const main = [...d.buttons].reverse().find((b) => b.style !== 'cancel') ?? d.buttons[0];
        press(main);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (Platform.OS !== 'web' || !d) return null;
  const row = !d.sheet && d.buttons.length <= 2;
  const ordered = d.sheet ? d.buttons : [...d.buttons].sort((a, b) => (a.style === 'cancel' ? -1 : b.style === 'cancel' ? 1 : 0));

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => press(cancel)}>
      <Pressable accessibilityRole="none" onPress={() => cancel && press(cancel)}
        style={{ flex: 1, backgroundColor: 'rgba(10,10,9,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Pressable accessibilityRole="none" onPress={() => {}}
          style={{ width: '100%', maxWidth: d.sheet ? 380 : 420, backgroundColor: c.card, borderRadius: radius.lg, padding: 22, gap: 14, borderWidth: 1, borderColor: c.border }}>
          {d.title ? <Text accessibilityRole="header" style={{ fontFamily: display, fontSize: 21, color: c.text }}>{d.title}</Text> : null}
          {d.message ? <Text style={{ fontSize: 15, color: c.muted, lineHeight: 21 }}>{d.message}</Text> : null}
          {d.prompt ? (
            <TextInput autoFocus value={value} onChangeText={setValue} placeholder={d.prompt.placeholder}
              secureTextEntry={d.prompt.secure} placeholderTextColor={c.muted}
              style={{ height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, fontSize: 16, color: c.text, backgroundColor: c.bg }} />
          ) : null}
          <View style={{ flexDirection: row ? 'row' : 'column', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            {ordered.map((b, i) => {
              const primary = !d.sheet && b.style !== 'cancel' && b === ordered[ordered.length - 1];
              const color = b.style === 'destructive' ? c.danger : primary ? c.accentText : c.text;
              return (
                <Pressable key={i} onPress={() => press(b)} accessibilityRole="button"
                  style={(st) => ({
                    paddingVertical: 11, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center',
                    backgroundColor: primary ? (b.style === 'destructive' ? c.danger : c.accent) : isHovered(st) ? c.soft : 'transparent',
                    borderWidth: primary ? 0 : 1, borderColor: c.border,
                  })}>
                  <Text style={{ fontSize: 15, fontWeight: b.style === 'cancel' ? '400' : '600', color: primary && b.style === 'destructive' ? '#fff' : color }}>{b.text}</Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
