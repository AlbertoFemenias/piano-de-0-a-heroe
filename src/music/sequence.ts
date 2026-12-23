/** Convierte una configuración (progresión, patrones, tempo…) en acordes y notas con su tiempo. */
import {
  above, bassTone, chordName, chordTones, colorize, degreeBase, mod, nameInChord, nearestBass, nearestVoicing,
  parseRoman, spell, stack, tonic, toneName, type Chord, type Color, type Tone
} from './theory';
import { LEFT, RIGHT, stepDown, stepUp, type Ctx, type Ev } from './patterns';
import { addFingers } from './fingers';
import { PROGRESSIONS, SCALES } from './progressions';

export type Hand = 'L' | 'R';
export type Fill = 'crom' | 'casc' | 'sus' | 'grace' | 'gosp' | 'pass';
export interface Section { lab: string; lh: string; rh: string; n: number; t?: string; fl?: Fill[]; ev?: boolean; co?: Color;
  /** Acordes propios de esta parte y sus tiempos; sin ellos, los de la progresión. */ pr?: string; du?: number[];
  /** Paso que hay que saber para tocarla, si no se deduce de sus patrones. */ need?: string;
  /** Letra de cada acorde de esta parte. */ ly?: string[] }
export interface MusicConfig {
  prog?: string; custom?: string;
  /** Tiempos de cada acorde de `custom`, si no duran un compás. */ durs?: number[];
  key: number; min?: boolean | number;
  lh: string; rh: string; bpm: number; meter?: number; bars?: number;
  voic?: 'root' | 'smooth'; color?: Color; fills?: Fill[]; every?: boolean;
  bassLo?: number; bassHi?: number; arr?: Section[]; end?: string;
  /** 0 = recto; 0.33 = tresillo de swing completo. */
  swing?: number; drums?: string;
  /** Letra: lo que se canta en cada acorde, y si los acordes se escriben en inglés. */
  ly?: string[]; letters?: boolean;
  /** Teclas con las que se improvisa; sin ellas, la escala de la progresión. */
  pool?: number[] | 'acorde';
}
export interface SeqChord {
  c: Chord; tn: Tone[]; name: string; start: number; dur: number; rh: number[]; B: number;
  /** Posición en la progresión base (-1 en el acorde final) y parte del arreglo. */
  k: number; si: number; sec?: string; lh: string; rhp: string; fills: Fill[]; every?: boolean; color?: Color; ly?: string;
}
export interface Note {
  t: number; d: number;
  /** Dedo, de 1 (pulgar) a 5 (meñique). */
  f?: number;
  /** Duración que se dibuja: se corta al repetirse la misma tecla, aunque el pedal la siga sosteniendo. */
  s: number;
  m: number; v: number; h: Hand; label: string; ci: number
}
export interface Sequence {
  key: Tone; min: boolean; scale: number[]; meter: number; length: number;
  chords: SeqChord[]; progLength: number; ends: boolean; pool?: number[] | 'acorde';
}

const progOf = (cfg: MusicConfig) => (cfg.custom ? null : PROGRESSIONS.find(p => p.id === cfg.prog) || PROGRESSIONS[0]);
export const isMinor = (cfg: MusicConfig) => { const p = progOf(cfg); return p ? !!p.min : !!cfg.min };
export const tokensOf = (cfg: MusicConfig) => {
  const key = tonic(cfg.key, isMinor(cfg));
  return (progOf(cfg)?.r || cfg.custom || '').trim().split(/\s+/).filter(t => parseRoman(t, key));
};

export function buildSequence(cfg: MusicConfig): Sequence {
  const p = progOf(cfg), min = isMinor(cfg), key = tonic(cfg.key, min), M = cfg.meter || 4;
  let base = tokensOf(cfg);
  if (!base.length) base = ['I'];
  type Slot = { tok: string; k: number; si: number; sec?: Section; dur?: number; ly?: string };
  let slots: Slot[] = base.map((tok, k) => ({ tok, k, si: 0, dur: cfg.durs?.[k], ly: cfg.ly?.[k] }));
  if (cfg.arr) {
    slots = cfg.arr.flatMap((sec, si) => Array.from({ length: sec.n }).flatMap((_, r) => (sec.pr ? sec.pr.split(' ') : base).map((tok, k, own) => ({ tok, k, si, sec, ly: sec.ly?.[r * own.length + k], dur: sec.pr ? sec.du?.[k] : cfg.durs?.[k] }))));
    if (cfg.end) slots.push({ tok: cfg.end, k: -1, si: cfg.arr.length, sec: { lab: 'Final', lh: 'endL', rh: 'endR', n: 1 } });
  }
  const chords = slots.map(s => colorize(parseRoman(s.tok, key)!, s.sec?.co || cfg.color));
  const tones = chords.map(c => chordTones(c)), pcs = tones.map(t => t.map(x => x.pc));

  // Dos pasadas: la segunda parte del final de la primera, para que la vuelta también enlace bien.
  const voices: number[][] = [], basses: number[] = [];
  let pv: number[] | null = null, pb: number | null = null;
  for (let pass = 0; pass < 2; pass++) chords.forEach((c, i) => {
    voices[i] = pv = cfg.voic === 'root' ? stack(pcs[i], 60) : nearestVoicing(pcs[i], pv);
    const lh = slots[i].sec?.lh || cfg.lh, rh = slots[i].sec?.rh || cfg.rh;
    basses[i] = pb = nearestBass(lh === 'pedal' ? key.pc : bassTone(c, tones[i]).pc, pb, ...(lh === 'balada' && rh.startsWith('frase') ? [] : [cfg.bassLo, cfg.bassHi]));
    // El 1–5–8 sube una octava: si acabaría en una tecla de la derecha, empieza una octava más abajo.
    if (lh === 'balada' && !rh.startsWith('frase') && voices[i].includes(pb + 12) && pb >= 48) basses[i] = pb -= 12;
  });

  let start = 0;
  const seq: SeqChord[] = chords.map((c, i) => {
    const s = slots[i], lh = s.sec?.lh || cfg.lh;
    const own = s.dur ? s.dur : p?.dur ? (s.k >= 0 ? p.dur[s.k] : M * 2) : M * (cfg.bars || 1);
    let name = chordName(c);
    if (lh === 'pedal' && mod(c.r.pc, 12) !== key.pc && !name.includes('/')) name += '/' + toneName(key);
    const x: SeqChord = {
      c, tn: tones[i], name, start, dur: own, rh: voices[i], B: basses[i], k: s.k, si: s.si, sec: s.sec?.lab,
      lh, rhp: s.sec?.rh || cfg.rh, fills: s.k < 0 ? [] : s.sec?.fl || (s.sec ? [] : cfg.fills || []),
      ly: s.ly, every: s.sec?.ev ?? cfg.every, color: s.sec?.co || cfg.color
    };
    start += own;
    return x;
  });
  return {
    key, min, scale: (SCALES[p?.sc || 'pmaj'] || SCALES.pmaj).iv, meter: M, length: start, chords: seq,
    progLength: base.length, ends: !!cfg.arr, pool: cfg.pool
  };
}

/** Generador pseudoaleatorio con semilla: la misma pasada siempre da las mismas notas. */
export function seeded(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 };
}

type Raw = Ev & { h: Hand; L?: Record<number, string> };

function contextFor(seq: Sequence, i: number, pick: Ctx['pick'], mem: Ctx['mem']): Ctx {
  const x = seq.chords[i], next = seq.chords[(i + 1) % seq.chords.length], B = x.B;
  const f5 = x.tn.find(t => degreeBase(t.lab) === '5'), t3 = x.tn.find(t => ['3', '2', '4'].includes(degreeBase(t.lab)));
  const P5 = f5 ? above(f5.pc, B) : B + 7, T3 = t3 ? above(t3.pc, B) : B + 4;
  return {
    seq, i, chord: x, next, B, O: B + 12, P5, T3, B2: P5 - 12 >= 33 ? P5 - 12 : P5, t3i: T3 - B, NB: next.B, AP: B, V: x.rh,
    LC: x.tn.filter(t => t.pc !== mod(B, 12)).slice(0, 3).map(t => above(t.pc, B)).sort((a, b) => a - b),
    M: seq.meter, pick, mem
  };
}

export const hasFill = (seq: Sequence, i: number) => {
  const x = seq.chords[i];
  return x.fills.length > 0 && (!!x.every || x.k % 4 === 3 || x.k === seq.progLength - 1);
};

function applyFills(out: Raw[], c: Ctx, seq: Sequence) {
  const F = c.chord.fills, dur = c.chord.dur;
  if (!hasFill(seq, c.i)) return;
  const last = Math.max(0, dur - 1), tn = c.chord.tn;
  const t3 = tn.find(t => degreeBase(t.lab) === '3'), f5 = tn.find(t => degreeBase(t.lab) === '5'), major = t3?.lab === '3';
  const cut = (h: Hand, from: number) => {
    for (let k = out.length - 1; k >= 0; k--) {
      const e = out[k];
      if (e.h !== h) continue;
      if (e.t >= from - 1e-6) out.splice(k, 1); else if (e.t + e.d > from) e.d = from - e.t;
    }
  };
  if (t3 && F.includes('sus')) {
    const lim = Math.min(2, dur / 2), more: Raw[] = [];
    for (const e of out) {
      if (e.h !== 'R' || e.t >= lim - 1e-6) continue;
      const plain = e.n;
      e.n = plain.map(m => (mod(m, 12) === t3.pc ? m + (major ? 1 : 2) : m));
      if (e.t + e.d > lim + 1e-6) { more.push({ t: lim, d: e.t + e.d - lim, n: plain, v: e.v, h: 'R' }); e.d = lim - e.t }
    }
    out.push(...more);
  }
  if (t3 && F.includes('grace') && !F.includes('sus')) {
    const g = c.V.find(m => mod(m, 12) === t3.pc);
    if (g != null) {
      for (const e of out) if (e.h === 'R' && e.t < 1e-6) { e.t = .12; e.d = Math.max(.1, e.d - .12) }
      out.push({ t: 0, d: .13, n: [g - 1], v: .5, h: 'R', L: { [g - 1]: toneName(spell(mod(g - 1, 12), (t3.l + 6) % 7)) } });
    }
  }
  if (t3 && f5 && F.includes('gosp') && dur >= 3) {
    const a = dur - 2;
    const neighbour = c.V.map(m => { const p = mod(m, 12); return p === t3.pc ? m + (major ? 1 : 2) : p === f5.pc ? m + (major ? 2 : 1) : m });
    cut('R', a);
    out.push({ t: a, d: .95, n: neighbour, v: .58, h: 'R' }, { t: a + 1, d: 1, n: c.V, v: .55, h: 'R' });
  }
  if (F.includes('pass') && c.NB !== c.B) {
    const pb = c.NB > c.B ? stepDown(c, c.NB) : stepUp(c, c.NB);
    if (pb !== c.B) {
      cut('L', last); cut('R', last);
      const third = stepUp(c, stepUp(c, pb + 12));
      out.push({ t: last, d: 1, n: [pb], v: .55, h: 'L' }, { t: last + .25, d: .75, n: [pb + 12], v: .45, h: 'L' },
        { t: last + .5, d: .5, n: [third], v: .48, h: 'R' }, { t: last + .75, d: .25, n: [third + 12], v: .5, h: 'R' });
    }
  }
  if (F.includes('crom') && c.NB !== c.B) {
    cut('L', last);
    const up = c.NB > c.B, ap = up ? c.NB - 1 : c.NB + 1, target = c.next.tn.find(t => t.pc === mod(c.NB, 12));
    out.push({ t: last, d: 1, n: [ap], v: .74, h: 'L', L: target ? { [ap]: toneName(spell(mod(ap, 12), (target.l + (up ? 6 : 1)) % 7)) } : undefined });
  }
  if (F.includes('casc')) {
    cut('R', last); cut('L', last);
    c.V.map(m => m - 12).concat(c.V).slice(-6).forEach((m, k) => out.push({ t: last + k / 6, d: 1 - k / 6, n: [m], v: .42 + k * .05, h: k < 2 ? 'L' : 'R' }));
  }
}

/** Desplaza las corcheas a contratiempo; las fracciones intermedias se reparten en proporción. */
export function swingTime(t: number, amount: number): number {
  if (!amount) return t;
  const b = Math.floor(t + 1e-6), f = Math.max(0, t - b), mid = .5 + amount * .5;
  return b + (f <= .5 ? f / .5 * mid : mid + (f - .5) / .5 * (1 - mid));
}

/** Todas las notas de una pasada. `seed` cambia las partes improvisadas de una vuelta a otra. */
export function notesOf(seq: Sequence, cfg: MusicConfig, seed = 1): Note[] {
  const rnd = seeded(seed), pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)], mem = { melody: null as number | null };
  const notes: Note[] = [];
  seq.chords.forEach((x, i) => {
    const raw: Raw[] = [], M = seq.meter, blocks = Math.ceil(x.dur / M), c = contextFor(seq, i, pick, mem);
    for (let b = 0; b < blocks; b++) {
      const nx = b === blocks - 1 ? c.NB : c.B;
      c.AP = nx > c.B ? nx - 1 : nx < c.B ? nx + 1 : c.B + 9;
      const add = (h: Hand) => (e: Ev) => {
        const t = e.t + b * M;
        if (t < x.dur - 1e-6) raw.push({ ...e, t, d: Math.min(e.d, x.dur - t), h });
      };
      (LEFT[x.lh] || LEFT.oct).f(c).forEach(add('L'));
      (RIGHT[x.rhp] || RIGHT.bloque).f(c).forEach(add('R'));
    }
    applyFills(raw, c, seq);
    // «Nota que aguanta»: si el bajo no cambia dentro del compás, se alarga en vez de repetirse.
    const prev = seq.chords[i - 1];
    if (x.lh === 'sosten' && prev?.lh === 'sosten' && prev.B === x.B && x.start % M) {
      for (const n of notes) if (n.h === 'L' && Math.abs(n.t + n.d - x.start) < 1e-6) n.d += x.dur;
      for (let k = raw.length - 1; k >= 0; k--) if (raw[k].h === 'L') raw.splice(k, 1);
    }
    // Una octava de la izquierda no pisa la tecla que está usando la derecha: se queda en la nota de abajo.
    const right = raw.filter(e => e.h === 'R');
    for (const e of raw) if (e.h === 'L' && e.n.length > 1) {
      const free = e.n.filter((m, k) => !k || !right.some(r => r.n.includes(m) && r.t < e.t + e.d - 1e-6 && e.t < r.t + r.d - 1e-6));
      e.n = free;
    }
    for (const e of raw) {
      const t0 = swingTime(x.start + e.t, cfg.swing || 0), t1 = swingTime(x.start + e.t + e.d, cfg.swing || 0);
      for (const m of new Set(e.n)) notes.push({ t: t0, d: Math.max(.05, t1 - t0), s: 0, m, v: e.v, h: e.h, ci: i, ...(e.f && e.f.length === e.n.length ? { fx: e.f[e.n.indexOf(m)] } : {}), ...(/^(impro|improsi|improt|una|responde|frase.)$/.test(x.rhp) && e.h === 'R' ? { line: true } : {}), label: e.L?.[m] || nameInChord(m, x.tn, seq.key) });
    }
  });
  notes.sort((a, b) => a.t - b.t || a.m - b.m);
  const next = new Map<number, number>();
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    n.s = Math.max(.08, Math.min(n.d, (next.get(n.m) ?? Infinity) - n.t));
    next.set(n.m, n.t);
  }
  return addFingers(notes);
}

/** Primera y última tecla que hacen falta, ampliadas a un mínimo cómodo y a teclas blancas de referencia. */
export function keyRange(notes: Pick<Note, 'm'>[], minOctaves = 2): [number, number] {
  let lo = 60, hi = 60;
  if (notes.length) { lo = Math.min(...notes.map(n => n.m)); hi = Math.max(...notes.map(n => n.m)) }
  const down = (m: number) => { while (![0, 5].includes(mod(m, 12))) m--; return m };
  const up = (m: number) => { while (![4, 11].includes(mod(m, 12))) m++; return m };
  lo = down(lo); hi = up(hi);
  while (hi - lo + 1 < minOctaves * 12) { if (hi < 84) hi = up(hi + 1); if (hi - lo + 1 < minOctaves * 12) lo = down(lo - 1) }
  return [lo, hi];
}
