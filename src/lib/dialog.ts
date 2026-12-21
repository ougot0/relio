import { ActionSheetIOS, Alert, Platform, type AlertButton } from 'react-native';

/**
 * Boîtes de dialogue communes iPhone + web.
 * - iPhone : Alert / ActionSheetIOS natifs (rien ne change).
 * - Web : react-native-web ne fait RIEN pour Alert.alert et n'a ni Alert.prompt ni ActionSheetIOS.
 *   On les remplace par une fenêtre maison affichée par <DialogHost/> (monté dans app/_layout).
 */

export interface DialogButton { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: (value?: string) => void }
export interface DialogRequest {
  title?: string; message?: string; buttons: DialogButton[];
  /** Champ texte (équivalent Alert.prompt). */
  prompt?: { defaultValue?: string; placeholder?: string; secure?: boolean };
  /** Présentation en liste verticale (menu d'actions). */
  sheet?: boolean;
}

type Listener = (d: DialogRequest | null) => void;
const queue: DialogRequest[] = [];
let listener: Listener | null = null;

export function subscribeDialogs(l: Listener) {
  listener = l;
  l(queue[0] ?? null);
  return () => { if (listener === l) listener = null; };
}

/** Ferme la fenêtre courante et affiche la suivante. */
export function closeDialog() {
  queue.shift();
  listener?.(queue[0] ?? null);
}

export function showDialog(d: DialogRequest) {
  queue.push(d);
  if (queue.length === 1) listener?.(d);
}

/** Confirmation simple : résout true si l'utilisateur valide. */
export function confirm(title: string, message?: string, confirmText = 'Confirmer', destructive = false): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}

interface SheetOptions {
  options: string[]; title?: string; message?: string;
  cancelButtonIndex?: number; destructiveButtonIndex?: number | number[];
}

/** Menu d'actions : ActionSheetIOS sur iPhone, menu maison ailleurs. Même signature. */
export function showActionSheet(o: SheetOptions, cb: (index: number) => void) {
  if (Platform.OS === 'ios') return ActionSheetIOS.showActionSheetWithOptions(o, cb);
  const destructive = Array.isArray(o.destructiveButtonIndex) ? o.destructiveButtonIndex : [o.destructiveButtonIndex];
  showDialog({
    title: o.title, message: o.message, sheet: true,
    buttons: o.options.map((text, i) => ({
      text,
      style: i === o.cancelButtonIndex ? 'cancel' : destructive.includes(i) ? 'destructive' : 'default',
      onPress: () => cb(i),
    })),
  });
}

function toButtons(buttons?: AlertButton[]): DialogButton[] {
  if (!buttons?.length) return [{ text: 'OK' }];
  return buttons.map((b) => ({ text: b.text ?? 'OK', style: b.style, onPress: b.onPress ? () => b.onPress!() : undefined }));
}

if (Platform.OS === 'web') {
  const A = Alert as unknown as Record<string, unknown>;
  A.alert = (title: string, message?: string, buttons?: AlertButton[]) => showDialog({ title, message, buttons: toButtons(buttons) });
  // Alert.prompt(title, message, callbackOrButtons, type, defaultValue)
  A.prompt = (title: string, message?: string, cb?: ((v: string) => void) | AlertButton[], type?: string, defaultValue?: string) => {
    const ok = typeof cb === 'function'
      ? [{ text: 'Annuler', style: 'cancel' as const }, { text: 'OK', onPress: (v?: string) => cb(v ?? '') }]
      : (cb ?? [{ text: 'OK' }]).map((b) => ({ text: b.text ?? 'OK', style: b.style, onPress: (v?: string) => (b.onPress as ((x: string) => void) | undefined)?.(v ?? '') }));
    showDialog({ title, message, buttons: ok, prompt: { defaultValue, secure: type === 'secure-text' } });
  };
}
