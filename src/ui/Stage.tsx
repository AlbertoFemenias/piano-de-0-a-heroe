/** El rollo de notas y el teclado. El rollo se dibuja en un canvas; las teclas son elementos que se pueden tocar. */
import { effect, type Signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { isBlack, mod, noteName, romanText } from '../music/theory';
import type { Note } from '../music/sequence';
import type { Player } from '../audio/player';
import { settings } from '../state/store';
import { press, register, release } from './live';

export type MarkKind = 'R' | 'L' | 'gR' | 'gL' | 'sel' | 'ok' | 'bad' | 'dot' | 'full';
export interface Mark { m: number; c: MarkKind; t?: string; f?: number }

export interface StageProps {
  player?: Player | null;
  marks?: Signal<Mark[]>;
  range: [number, number];
  roll?: boolean;
  romans?: boolean;
  /** Se llama al pulsar una tecla, en pantalla o con el ordenador. */
  onKey?: (m: number) => void;
  /** Teclas seguras: una escala, unas teclas concretas o solo las del acorde. */
  scale?: { root: number; iv: number[]; keys?: number[]; chord?: boolean } | null;
  silentKeys?: boolean;
  /** No enseña en el teclado lo que le toca a la persona: tiene que leerlo. */
  blind?: boolean;
  label?: string;
}

const HAND = { R: '#ffc629', L: '#59bdff' };
interface Geo { x: number; w: number; black: boolean }
function geometry([lo, hi]: [number, number]): Map<number, Geo> {
  const whites: number[] = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const w = 100 / whites.length, g = new Map<number, Geo>();
  whites.forEach((m, i) => g.set(m, { x: i * w, w, black: false }));
  for (let m = lo; m <= hi; m++) if (isBlack(m)) {
    const left = g.get(m - 1);
    // Las negras no van centradas: Do♯ y Fa♯ tiran a la izquierda, Re♯ y La♯ a la derecha.
    const lean = ({ 1: -.09, 3: .09, 6: -.12, 8: 0, 10: .12 } as Record<number, number>)[mod(m, 12)];
    if (left) g.set(m, { x: left.x + w - w * .31 + w * lean, w: w * .62, black: true });
  }
  return g;
}

export function Stage({ player, marks, range, roll = true, romans = false, onKey, scale, silentKeys, blind, label }: StageProps) {
  const [lo, hi] = range;
  const names = settings.value.names;
  const geo = useMemo(() => geometry([lo, hi]), [lo, hi]);
  const canvas = useRef<HTMLCanvasElement>(null), keys = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<number, HTMLElement>());
  const lit = useRef(new Map<number, string>());
  const cb = useRef(onKey);
  cb.current = onKey;

  useLayoutEffect(() => {
    const map = new Map<number, HTMLElement>();
    keys.current!.querySelectorAll<HTMLElement>('[data-m]').forEach(e => map.set(+e.dataset.m!, e));
    els.current = map;
    lit.current.clear();
    map.forEach(e => { e.removeAttribute('data-c'); (e.firstChild as HTMLElement).textContent = e.dataset.n || '' });
  }, [lo, hi, names]);

  /** Aplica a cada tecla su clase y su etiqueta, tocando solo las que cambian. */
  const paint = (active: Map<number, { c: string; t: string; f?: number }>) => {
    const prev = lit.current;
    for (const m of prev.keys()) if (!active.has(m)) { const e = els.current.get(m); if (e) { e.removeAttribute('data-c'); e.removeAttribute('data-f'); (e.firstChild as HTMLElement).textContent = e.dataset.n || '' } prev.delete(m) }
    for (const [m, a] of active) {
      const k = a.c + a.t + (a.f || '');
      if (prev.get(m) === k) continue;
      const e = els.current.get(m);
      if (e) { e.dataset.c = a.c; if (a.f) e.dataset.f = String(a.f); else e.removeAttribute('data-f'); (e.firstChild as HTMLElement).textContent = a.t }
      prev.set(m, k);
    }
  };

  const draw = () => {
    const cv = canvas.current, fingers = settings.peek().fingers, active = new Map<number, { c: string; t: string; f?: number }>();
    marks?.peek().forEach(k => active.set(k.m, { c: k.c, f: k.f, t: k.t ?? (k.c === 'dot' || k.c === 'full' ? '' : noteName(k.m)) }));
    if (!player) { if (cv) cv.getContext('2d')!.clearRect(0, 0, cv.width, cv.height); paint(active); return }
    const g = player.position(), playing = player.status.peek() === 'playing' || player.status.peek() === 'counting';
    const you = player.you.peek(), mine = (h: 'L' | 'R') => you === 'both' || you === h, showApp = you !== null;
    const [a, b] = player.span, L = b - a, seq = player.seq;
    const once = seq.ends && !player.region.peek();

    if (scale && playing && g >= 0) {
      const ch = seq.chords[player.chord.peek()], inChord = new Set(ch?.tn.map(t => t.pc));
      for (let m = 60; m <= hi; m++) { const pc = mod(m, 12); if (scale.chord ? inChord.has(pc) && m < 77 : scale.keys ? scale.keys.includes(m) : scale.iv.some(v => mod(scale.root + v, 12) === pc)) active.set(m, { c: inChord.has(pc) ? 'full' : 'dot', t: '' }) }
    }

    if (cv && roll) {
      const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr) }
      const c = cv.getContext('2d')!;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      if (H > 8) {
        const ppb = Math.max(44, H / (seq.meter === 6 ? 7 : seq.chords.some(x => x.rhp === 'tresillos') ? 3.8 : 5.5)), beats = H / ppb, y = (beat: number) => H - (beat - g) * ppb;
        c.fillStyle = 'rgba(255,255,255,.055)';
        for (const k of geo.values()) if (k.black) c.fillRect(k.x * W / 100, 0, k.w * W / 100, H);
        for (const [m, k] of geo) if (mod(m, 12) === 0) c.fillStyle = m === 60 ? 'rgba(255,107,127,.75)' : 'rgba(255,255,255,.13)', c.fillRect(Math.round(k.x * W / 100), 0, 1, H);
        for (let q = Math.ceil(Math.max(g, 0)); q < g + beats; q++) {
          const beat = a + (((q % L) + L) % L), bar = Math.abs((beat / seq.meter) % 1) < 1e-6;
          if (once && q > L) break;
          c.fillStyle = bar ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.09)';
          c.fillRect(0, Math.round(y(q)), W, 1);
        }
        const font = 'Atkinson, Alteraciones, system-ui, sans-serif';
        const p0 = Math.max(0, Math.floor(g / L)), p1 = Math.max(p0, Math.floor((g + beats) / L));
        for (let pass = p0; pass <= p1; pass++) {
          if (once && pass > 0) break;
          const base = pass * L - a;
          c.textBaseline = 'alphabetic'; c.textAlign = 'left';
          if (W > 640) for (const x of seq.chords) {
            if (x.start < a || x.start >= b) continue;
            const yy = y(base + x.start);
            if (yy < 12 || yy > H + 2) continue;
            // Si una nota pasa por ahí, el nombre no se leería: ya está en la tira de acordes.
            if (player.notes(pass).some(n => n.t < x.start + 24 / ppb && n.t + n.s > x.start && (geo.get(n.m)?.x ?? 100) * W / 100 < 84)) continue;
            c.font = `700 14px ${font}`; c.fillStyle = 'rgba(255,255,255,.62)';
            c.fillText(x.name, 8, yy - 6);
            if (romans) { const w = c.measureText(x.name).width; c.font = `400 12px ${font}`; c.fillStyle = 'rgba(255,255,255,.45)'; c.fillText(romanText(x.c.tok), 14 + w, yy - 6) }
          }
          const ns: Note[] = player.notes(pass);
          for (const n of ns) {
            if (n.t < a - 1e-6) continue;
            if (n.t >= b - 1e-6) break;
            const s = base + n.t, e = base + Math.min(n.t + n.s, b), k = geo.get(n.m);
            if (e < g || s > g + beats || !k) { if (s > g + beats) break; continue }
            const x = k.x * W / 100 + 1.5, w = k.w * W / 100 - 3, bottom = Math.min(H + 12, y(s) - 1), top = Math.min(y(e) + 2, bottom - 9), h = bottom - top;
            const hand = playing ? player.handAt(pass) : you, own = !showApp || hand === 'both' || hand === n.h, now = s <= g && e > g && playing;
            c.globalAlpha = own ? (now ? 1 : .92) : .3;
            c.fillStyle = now && own ? '#fff' : HAND[n.h];
            c.beginPath(); c.roundRect(x, top, w, h, Math.min(w / 2, h / 2, 9)); c.fill();
            if (now && own) { c.globalAlpha = .75; c.fillStyle = HAND[n.h]; c.beginPath(); c.roundRect(x, top, w, h, Math.min(w / 2, h / 2, 9)); c.fill() }
            if (own && h > 15 && s > g - .02) {
              c.font = `700 ${Math.min(13, w * .62)}px ${font}`;
              if (c.measureText(n.label).width < w + 1 && w > 13) { c.globalAlpha = 1; c.fillStyle = '#2a0a16'; c.textAlign = 'center'; c.fillText(n.label, x + w / 2, bottom - 5); c.textAlign = 'left' }
            }
            // En una nota corta el dedo no cabe dentro: va justo encima, si la misma tecla no vuelve a sonar enseguida.
            const inside = h > (w > 20 ? 34 : 30);
            if (fingers && own && n.f && w > 11 && s > g - .02 && (inside || !ns.some(o => o !== n && o.m === n.m && Math.abs(o.t - n.t) < n.s + 22 / ppb))) {
              const r = Math.min(9, w / 2 - 1), cy = inside ? bottom - 27 : top - r - 1;
              c.globalAlpha = 1; c.fillStyle = '#2a0a16'; c.beginPath(); c.arc(x + w / 2, cy, r, 0, 7); c.fill();
              c.fillStyle = '#fff'; c.font = `700 ${r * 1.45}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n.f), x + w / 2, cy + .5); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
            }
            c.globalAlpha = 1;
          }
        }
        if (once && g + beats > L) { const yy = y(L); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, yy - 3, W, 1); c.fillRect(0, yy, W, 3) }
      }
    }
    if (playing && g >= 0) {
      const { pass, beat } = player.local(g);
      for (const n of player.notes(pass)) {
        if (n.t > beat) break;
        if (n.t < a - 1e-6 || n.t + Math.max(n.s - .05, .06) <= beat) continue;
        if (blind && showApp && mine(n.h)) continue;
        const own = !showApp || mine(n.h), old = active.get(n.m);
        if (old && !own && old.c.length === 1) continue;
        active.set(n.m, { c: (own ? '' : 'g') + n.h, t: n.label, f: fingers && own ? n.f : undefined });
      }
    }
    paint(active);
  };
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const ro = new ResizeObserver(() => { drawRef.current() });
    if (canvas.current) ro.observe(canvas.current);
    void document.fonts?.ready.then(() => drawRef.current());
    return () => ro.disconnect();
  }, []);
  useEffect(() => { drawRef.current() });
  useEffect(() => effect(() => {
    marks?.value; player?.you.value; player?.region.value; player?.speed.value; void settings.value.fingers;
    const on = player?.active.value;
    drawRef.current();
    if (!on) return;
    let raf = 0;
    const loop = () => { drawRef.current(); raf = requestAnimationFrame(loop) };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }), [player, marks]);

  /* tocar */
  const down = (m: number) => { els.current.get(m)?.setAttribute('data-down', ''); cb.current?.(m) };
  const up = (m: number) => els.current.get(m)?.removeAttribute('data-down');
  useEffect(() => register({ down, up }), [lo, hi]);
  const fingers = useRef(new Map<number, number>());
  const keyAt = (e: PointerEvent) => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-m]'); return t && keys.current!.contains(t) ? +t.dataset.m! : null };
  const start = (e: PointerEvent) => {
    const m = keyAt(e);
    if (m == null || e.button > 0) return;
    e.preventDefault();
    fingers.current.set(e.pointerId, m);
    if (!silentKeys) void press(m);
    down(m);
  };
  const move = (e: PointerEvent) => {
    const was = fingers.current.get(e.pointerId);
    if (was == null || cb.current) return;
    const m = keyAt(e);
    if (m == null || m === was) return;
    release(was); up(was);
    fingers.current.set(e.pointerId, m);
    void press(m, .6); down(m);
  };
  const end = (e: PointerEvent) => { const m = fingers.current.get(e.pointerId); if (m == null) return; fingers.current.delete(e.pointerId); release(m); up(m) };

  return (
    <div class="stage" data-roll={roll}>
      {roll && <canvas ref={canvas} class="roll" aria-hidden="true" />}
      <div class="felt" />
      <div class="keys" ref={keys} role="group" aria-label={label || 'Teclado de piano. También puedes tocar con las teclas A, S, D, F… del ordenador.'}
        onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerLeave={end} onContextMenu={e => e.preventDefault()}>
        {[...geo].map(([m, k]) => {
          const n = k.black ? '' : names === 'all' || (names === 'do' && mod(m, 12) === 0) ? noteName(m) : '';
          return <div key={m} class={k.black ? 'k b' : 'k w'} data-m={m} data-mid={m === 60 ? '' : undefined} data-n={n} style={`left:${k.x}%;width:${k.w}%`}><i /></div>;
        })}
      </div>
    </div>
  );
}
