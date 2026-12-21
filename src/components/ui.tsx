import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type TextInputProps, type ViewStyle,
} from 'react-native';
import { useSignedUrl } from '../lib/files';
import { isHovered } from '../lib/hover';
import { display, radius, space, useColors } from '../theme';

/** Largeur de lecture maximale (iPad / Mac). */
export const MAX_WIDTH = 760;

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, scroll = true, padded = true }: { children: ReactNode; scroll?: boolean; padded?: boolean }) {
  const c = useColors();
  const style = { padding: padded ? space.lg : 0, gap: space.md, paddingBottom: 48, width: '100%' as const, maxWidth: MAX_WIDTH, alignSelf: 'center' as const };
  return scroll ? (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={style} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic">
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, backgroundColor: c.bg }, style]}>{children}</View>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 4, marginBottom: space.sm }}>
      <Text style={{ fontFamily: display, fontSize: 30, color: c.text, letterSpacing: -0.2, lineHeight: 36 }}>{children}</Text>
      {sub ? <Text style={{ fontSize: 15, color: c.muted, lineHeight: 21 }}>{sub}</Text> : null}
      <View style={{ width: 24, height: 1, backgroundColor: c.gold, marginTop: 10 }} />
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={{ fontSize: 11, fontWeight: '600', color: c.gold, textTransform: 'uppercase', letterSpacing: 1.8, marginTop: space.lg }}>{children}</Text>;
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: object }) {
  const c = useColors();
  return <Text style={[{ fontSize: 16, color: muted ? c.muted : c.text, lineHeight: 22 }, style]}>{children}</Text>;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean; disabled?: boolean; icon?: IconName;
}) {
  const c = useColors();
  const bg = { primary: c.accent, secondary: c.card, danger: c.card, ghost: 'transparent' }[variant];
  const fg = { primary: c.accentText, secondary: c.text, danger: c.danger, ghost: c.accent }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        borderWidth: variant === 'secondary' || variant === 'danger' ? StyleSheet.hairlineWidth : 0, borderColor: c.border }]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={{ color: fg, fontSize: 16, fontWeight: '600', letterSpacing: 0.4 }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Input(props: TextInputProps & { label?: string }) {
  const c = useColors();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ fontSize: 14, color: c.muted, fontWeight: '500' }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.muted}
        accessibilityLabel={label ?? props.placeholder}
        {...rest}
        style={[styles.input, { backgroundColor: c.card, color: c.text, borderColor: c.border },
          props.multiline ? { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 } : null, style]}
      />
    </View>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  const c = useColors();
  const s = [styles.card, { backgroundColor: c.card, borderColor: c.border, shadowColor: '#5A4D40' }, style];
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={(st) => [...s, { opacity: st.pressed ? 0.7 : 1 }, isHovered(st) ? { borderColor: c.gold } : null]}>{children}</Pressable>
  ) : <View style={s}>{children}</View>;
}

export function Row({ icon, leading, title, subtitle, right, onPress, tint, active }: {
  icon?: IconName; leading?: ReactNode; title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; tint?: string;
  /** Élément sélectionné (listes en deux colonnes sur ordinateur). */
  active?: boolean;
}) {
  const c = useColors();
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, ...(active ? { borderColor: c.gold, backgroundColor: c.soft } : null) }}>
      {leading ?? (icon ? (
        <View style={[styles.iconBox, { backgroundColor: c.soft }]}><Ionicons name={icon} size={19} color={tint ?? c.gold} /></View>
      ) : null)}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: c.text }} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={{ fontSize: 14, color: c.muted }} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={c.muted} /> : null)}
    </Card>
  );
}

export function Chip({ label, active, onPress, color }: { label: string; active?: boolean; onPress?: () => void; color?: string }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} style={[styles.chip, { backgroundColor: active ? (color ?? c.accent) : c.card, borderColor: active ? (color ?? c.accent) : c.border }]}>
      <Text style={{ color: active ? c.accentText : c.text, fontSize: 14, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
}

export function Avatar({ path, name, size = 36 }: { path?: string | null; name: string; size?: number }) {
  const c = useColors();
  const url = useSignedUrl('avatars', path);
  const initials = name.split(' ').map((s) => s[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?';
  return url ? (
    <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: c.text, fontFamily: display, fontSize: size * 0.4 }}>{initials}</Text>
    </View>
  );
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  const c = useColors();
  return (
    <View style={{ alignItems: 'center', padding: space.xl, gap: space.sm }}>
      <Ionicons name={icon} size={36} color={c.muted} />
      <Text style={{ color: c.muted, fontSize: 15, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

export function Loading() {
  const c = useColors();
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}><ActivityIndicator color={c.accent} /></View>;
}

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={{ backgroundColor: color + '22', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function HeaderButton({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} accessibilityRole="button" hitSlop={10}
      style={{ paddingHorizontal: 4, marginRight: Platform.OS === 'web' ? 12 : 0 }}>
      <Ionicons name={icon} size={24} color={c.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: space.lg },
  input: { height: 50, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: space.md, fontSize: 16 },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } },
  iconBox: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chip: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 8 },
});
