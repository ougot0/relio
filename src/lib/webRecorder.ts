import { useRef, useState } from 'react';
import type { Picked } from './pickers';

/**
 * Enregistrement vocal dans le navigateur (MediaRecorder).
 * Le son est converti en WAV mono 16 kHz : c'est le seul format lu partout,
 * y compris par l'iPhone (qui ne lit pas le WebM produit par Chrome/Firefox).
 */
export function useWebRecorder() {
  const [isRecording, setRecording] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  async function start(): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return false;
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return false; }
    chunks.current = [];
    const r = new MediaRecorder(stream);
    r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
    r.start();
    rec.current = r;
    setRecording(true);
    return true;
  }

  async function stop(): Promise<Picked | null> {
    const r = rec.current;
    if (!r) return null;
    const done = new Promise<void>((res) => { r.onstop = () => res(); });
    r.stop();
    await done;
    r.stream.getTracks().forEach((t) => t.stop());
    rec.current = null;
    setRecording(false);
    const raw = new Blob(chunks.current, { type: r.mimeType });
    if (!raw.size) return null;
    try {
      const wav = await toWav(raw);
      return { uri: URL.createObjectURL(wav), name: 'vocal.wav', mime: 'audio/wav' };
    } catch {
      const mime = r.mimeType || 'audio/webm';
      return { uri: URL.createObjectURL(raw), name: mime.includes('mp4') ? 'vocal.m4a' : 'vocal.webm', mime };
    }
  }

  return { isRecording, start, stop };
}

async function toWav(blob: Blob, rate = 16000): Promise<Blob> {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  ctx.close().catch(() => {});
  const frames = Math.ceil(decoded.duration * rate);
  const off = new OfflineAudioContext(1, Math.max(frames, 1), rate);
  const src = off.createBufferSource();
  src.buffer = decoded;
  src.connect(off.destination);
  src.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  const buf = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const s = Math.max(-1, Math.min(1, pcm[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}
