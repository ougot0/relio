import { createElement } from 'react';
import { useColors } from '../theme';

/** Version web du sélecteur de date : champ HTML date / heure / date+heure, mêmes props que DateTimePicker. */
interface Props {
  value: Date; mode?: 'date' | 'time' | 'datetime';
  onChange?: (event: { type: 'set' }, date?: Date) => void;
  minimumDate?: Date; maximumDate?: Date; minuteInterval?: number;
  locale?: string; accessibilityLabel?: string;
}

const p2 = (n: number) => String(n).padStart(2, '0');
const dPart = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const tPart = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;

function format(d: Date, mode: Props['mode']) {
  return mode === 'time' ? tPart(d) : mode === 'datetime' ? `${dPart(d)}T${tPart(d)}` : dPart(d);
}

function parse(v: string, mode: Props['mode'], base: Date): Date | null {
  if (!v) return null;
  if (mode === 'time') {
    const [h, m] = v.split(':').map(Number);
    const d = new Date(base); d.setHours(h, m, 0, 0); return d;
  }
  const [date, time] = v.split('T');
  const [y, mo, da] = date.split('-').map(Number);
  const d = new Date(base);
  d.setFullYear(y, mo - 1, da);
  if (time) { const [h, m] = time.split(':').map(Number); d.setHours(h, m, 0, 0); }
  return isNaN(d.getTime()) ? null : d;
}

export default function DateField({ value, mode = 'date', onChange, minimumDate, maximumDate, minuteInterval, accessibilityLabel }: Props) {
  const c = useColors();
  return createElement('input', {
    type: mode === 'datetime' ? 'datetime-local' : mode,
    value: format(value, mode),
    min: minimumDate ? format(minimumDate, mode) : undefined,
    max: maximumDate ? format(maximumDate, mode) : undefined,
    step: mode !== 'date' && minuteInterval ? minuteInterval * 60 : undefined,
    'aria-label': accessibilityLabel ?? (mode === 'time' ? 'Heure' : 'Date'),
    onChange: (e: { target: { value: string } }) => {
      const d = parse(e.target.value, mode, value);
      if (d) onChange?.({ type: 'set' }, d);
    },
    style: {
      font: 'inherit', fontSize: 15, color: c.text, background: c.card, colorScheme: c.bg === '#0D0D0C' ? 'dark' : 'light',
      border: `1px solid ${c.border}`, borderRadius: 10, padding: '9px 12px', minHeight: 42, cursor: 'pointer', alignSelf: 'flex-start',
    },
  });
}
