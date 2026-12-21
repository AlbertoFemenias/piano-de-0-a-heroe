/** Tocar en directo: teclas de la pantalla y teclado del ordenador. */
import { playNote, startAudio, audioTime, loadPiano } from '../audio/engine';
import { settings } from '../state/store';

export interface LiveTarget { down: (m: number) => void; up: (m: number) => void }
const targets: LiveTarget[] = [];
export function register(t: LiveTarget) { targets.push(t); return () => { const i = targets.indexOf(t); if (i >= 0) targets.splice(i, 1) } }

const held = new Map<number, ReturnType<typeof playNote>>();
export const lastTouch = { at: 0 };
export async function press(m: number, v = .72) {
  lastTouch.at = Date.now();
  held.set(m, null);
  await startAudio();
  if (!held.has(m)) return tap(m, v);
  held.set(m, playNote(m, audioTime(), 9, v));
}
const tap = (m: number, v: number) => { playNote(m, audioTime(), .5, v) };
export function release(m: number) { const v = held.get(m); held.delete(m); v?.stop(audioTime() + .02, .14) }

/** Por posición física de la tecla, así vale para cualquier distribución. */
const CODES: Record<string, number> = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16, Quote: 17, BracketRight: 18
};
let octave = 0;
const downKeys = new Map<string, number>();
const typing = () => { const e = document.activeElement as HTMLElement | null; return !!e && (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && (e as HTMLInputElement).type !== 'range' || e.isContentEditable) };
export function installComputerKeys() {
  window.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || typing() || !settings.value.computerKeys || !targets.length) return;
    if (e.code === 'KeyZ' || e.code === 'KeyX') { octave = Math.max(-2, Math.min(1, octave + (e.code === 'KeyX' ? 1 : -1))); return }
    const o = CODES[e.code];
    if (o == null) return;
    e.preventDefault();
    const m = 60 + 12 * octave + o;
    downKeys.set(e.code, m);
    void press(m);
    targets[targets.length - 1].down(m);
  });
  const up = (code: string) => { const m = downKeys.get(code); if (m == null) return; downKeys.delete(code); release(m); targets.forEach(t => t.up(m)) };
  window.addEventListener('keyup', e => up(e.code));
  window.addEventListener('blur', () => [...downKeys.keys()].forEach(up));
  // El piano se descarga en cuanto la página está tranquila, para que el primer toque ya suene bien.
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback;
  if (idle) idle(() => void loadPiano()); else setTimeout(() => void loadPiano(), 600);
}
