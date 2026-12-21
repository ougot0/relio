import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { Picked } from './pickers';

/** Web (ordinateur) : glisser-déposer un fichier n'importe où sur la page. Sans effet sur iPhone. */
export function useFileDrop(onFile: (f: Picked) => void) {
  const [over, setOver] = useState(false);
  const cb = useRef(onFile);
  cb.current = onFile;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let depth = 0;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files');
    const enter = (e: DragEvent) => { if (hasFiles(e)) { depth++; setOver(true); } };
    const leave = (e: DragEvent) => { if (hasFiles(e) && --depth <= 0) { depth = 0; setOver(false); } };
    const overFn = (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); depth = 0; setOver(false);
      Array.from(e.dataTransfer!.files).forEach((f) => cb.current({ uri: URL.createObjectURL(f), name: f.name, mime: f.type || undefined }));
    };
    window.addEventListener('dragenter', enter); window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', overFn); window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter); window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', overFn); window.removeEventListener('drop', drop);
    };
  }, []);
  return over;
}
