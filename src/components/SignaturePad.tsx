import { useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useColors } from '../theme';
import { Button } from './ui';

/** Repère fixe : la signature est enregistrée en coordonnées 1000 × 400 (chemin SVG). */
const W = 1000;
const H = 400;

/** Affiche une signature enregistrée. */
export function SignatureView({ path, height = 120 }: { path: string; height?: number }) {
  const c = useColors();
  return (
    <View style={{ height, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: '#FFFFFF' }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        <Path d={path} stroke="#141414" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

/** Zone de signature au doigt (ou à la souris sur le web). */
export function SignaturePad({ onDone, onCancel }: { onDone: (path: string) => void; onCancel?: () => void }) {
  const c = useColors();
  const [path, setPath] = useState('');
  const size = useRef({ w: 1, h: 1 });
  const acc = useRef('');
  const pt = (x: number, y: number) => `${Math.round((x / size.current.w) * W)} ${Math.round((y / size.current.h) * H)}`;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { acc.current += ` M${pt(e.nativeEvent.locationX, e.nativeEvent.locationY)}`; setPath(acc.current); },
    onPanResponderMove: (e) => {
      if (acc.current.length > 55000) return;
      acc.current += ` L${pt(e.nativeEvent.locationX, e.nativeEvent.locationY)}`; setPath(acc.current);
    },
  })).current;
  const layout = (e: LayoutChangeEvent) => { size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; };
  const clear = () => { acc.current = ''; setPath(''); };

  return (
    <View style={{ gap: 8 }}>
      <View onLayout={layout} {...pan.panHandlers}
        style={{ aspectRatio: W / H, borderRadius: 12, borderWidth: 1, borderColor: c.gold, backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} pointerEvents="none">
          <Path d={`M40 ${H - 70} L${W - 40} ${H - 70}`} stroke="#E6E1D8" strokeWidth={3} />
          {path ? <Path d={path} stroke="#141414" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button variant="secondary" title="Effacer" onPress={clear} /></View>
        <View style={{ flex: 1 }}><Button icon="checkmark" title="Valider" disabled={!path} onPress={() => onDone(path.trim())} /></View>
      </View>
      {onCancel ? <Button variant="ghost" title="Annuler" onPress={onCancel} /> : null}
    </View>
  );
}
