/**
 * Patrones de acompañamiento. Cada uno recibe el contexto de un acorde y devuelve
 * eventos en pulsos: ev(inicio, duración, notas, intensidad).
 */
import { above, stack, degreeBase, mod, range, type Tone } from './theory';
import type { SeqChord, Sequence } from './sequence';

export interface Ev {
  t: number;
  d: number;
  n: number[];
  v: number;
  /** Dedos que pide el texto del paso, de grave a agudo. Sin ellos, los elige `fingers.ts`. */
  f?: number[];
}
export interface Ctx {
  seq: Sequence;
  i: number;
  chord: SeqChord;
  next: SeqChord;
  /** Bajo, su octava, quinta y tercera por encima, y quinta por debajo. */
  B: number;
  O: number;
  P5: number;
  T3: number;
  B2: number;
  t3i: number;
  /** Bajo del acorde siguiente y nota de aproximación hacia él. */
  NB: number;
  AP: number;
  /** Disposición de la derecha y acorde pequeño para la izquierda. */
  V: number[];
  LC: number[];
  /** Pulsos por compás. */
  M: number;
  pick: <T>(a: T[]) => T;
  mem: { melody: number | null };
}
export interface Pattern {
  n: string;
  f: (c: Ctx) => Ev[];
}

const ev = (t: number, d: number, n: number[], v: number): Ev => ({ t, d, n, v });
const keyScale = (c: Ctx) => (c.seq.min ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(v => mod(c.seq.key.pc + v, 12));
export const stepUp = (c: Ctx, m: number) => {
  const s = keyScale(c);
  let x = m + 1;
  while (!s.includes(mod(x, 12))) x++;
  return x;
};
export const stepDown = (c: Ctx, m: number) => {
  const s = keyScale(c);
  let x = m - 1;
  while (!s.includes(mod(x, 12))) x--;
  return x;
};
const sUp = stepUp,
  sDn = stepDown;
/** Tríada cuya nota de en medio se mueve por la escala: -1 la de abajo, 1 la de arriba. */
const breathe = (c: Ctx, [r, t, f]: number[], path: number[]) => path.map(d => [r, d < 0 ? sDn(c, t) : d > 0 ? sUp(c, t) : t, f]);
/** Una tríada y sus dos inversiones, subiendo, y vuelta a la de en medio. */
const climb = ([a, b, d]: number[]) => { const p = [[a, b, d], [b, d, a + 12], [d, a + 12, b + 12]]; return [p[0], p[1], p[2], p[1]] };
/** El acorde de la tonalidad en posición fundamental, por encima del Do central. */
const home = (c: Ctx) => { const r = above(c.seq.key.pc, 61), t = sUp(c, sUp(c, r)); return [r, t, sUp(c, sUp(c, t))] };
const tone = (c: Ctx, deg: string): Tone | undefined => c.chord.tn.find(t => degreeBase(t.lab) === deg);
type Beats = [number, number][];
const FREE: Beats[] = [
  [[0, 1], [1, 1], [2, 1.5], [3.5, 0.5]], [[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 0.5], [2.5, 1.5]],
  [[0, 2], [2.5, 0.5], [3, 1]], [[0, 1], [1.5, 0.5], [2, 1], [3, 1]]
];
const OFFBEAT: Beats[] = [[[0, 1], [1.5, 0.5], [2.5, 1.5]], [[0.5, 1], [1.5, 1], [3, 1]], [[0, 1.5], [1.5, 1.5], [3, 1]], [[0, 0.5], [1.5, 0.5], [2.5, 0.5], [3.5, 0.5]]];
const TRIPLETS: Beats[] = [
  [[0, 1 / 3], [1 / 3, 1 / 3], [2 / 3, 1 / 3], [1, 1], [2, 2]], [[0, 1], [1, 1 / 3], [4 / 3, 1 / 3], [5 / 3, 1 / 3], [2, 2]],
  [[0, 1 / 3], [1 / 3, 1 / 3], [2 / 3, 1 / 3], [1, 1], [2, 1 / 3], [7 / 3, 1 / 3], [8 / 3, 1 / 3], [3, 1]]
];
/** Notas con las que se improvisa: las que marque el ejercicio, las del acorde o la escala de la progresión. */
const poolOf = (c: Ctx): number[] => {
  if (c.seq.pool === 'acorde') return c.V;
  if (c.seq.pool) return c.seq.pool;
  const sp = c.seq.scale.map(v => mod(c.seq.key.pc + v, 12));
  return range(17).map(k => 66 + k).filter(m => sp.includes(m % 12));
};
/** 1–3–5–3 en corcheas; `d` es lo que dura cada nota: entera es ligado; corta, picado. */
const broken = (c: Ctx, d: number) => range(8).map(i => ev(i * 0.5, d, [[c.V[0], c.V[1], c.V[2], c.V[1]][i % 4]], i % 4 ? 0.48 : 0.6));
/** Melodías escritas, compás a compás: pulso, duración y tecla. */
type Bar = [number, number, number][];
const TUNES: Record<'a' | 'b', Bar[]> = {
  a: [[[0, 1.5, 76], [1.5, 0.5, 74], [2, 1, 76], [3, 1, 79]], [[0, 3, 74], [3, 1, 72]], [[0, 1.5, 72], [1.5, 0.5, 74], [2, 1, 76], [3, 1, 72]], [[0, 3, 69], [3, 1, 72]]],
  b: [[[0, 1.5, 81], [1.5, 0.5, 79], [2, 1, 77], [3, 1, 81]], [[0, 3, 79], [3, 1, 77]], [[0, 1.5, 76], [1.5, 0.5, 77], [2, 1, 79], [3, 1, 76]], [[0, 4, 74]]]
};
const tune = (c: Ctx, bars: Bar[]) => bars[Math.max(0, c.chord.k) % bars.length].map(([t, d, m]) => ev(t, d, [m], 0.72));
/** Una melodía al azar que empieza cada compás en una nota del acorde, si hay alguna entre las permitidas. */
function melody(c: Ctx, rhythms: Beats[], pool = poolOf(c)): Ev[] {
  const ct = c.chord.tn.map(t => t.pc);
  let k = pool.indexOf(c.mem.melody ?? -1);
  if (k < 0) k = pool.length >> 1;
  return c.pick(rhythms).map(([t, d], j) => {
    if (!j) {
      const start = k, near = pool.map((_, q) => q).filter(q => ct.includes(mod(pool[q], 12))).sort((a, b) => Math.abs(a - start) - Math.abs(b - start));
      k = near[0] ?? k;
    } else {
      const by = c.pick([-2, -1, -1, 1, 1, 2]);
      // En el borde se da la vuelta, para no quedarse repitiendo la última tecla.
      k = pool[k + by] !== undefined ? k + by : Math.max(0, Math.min(pool.length - 1, k - by));
    }
    c.mem.melody = pool[k];
    return ev(t, d, [pool[k]], j ? 0.5 : 0.62);
  });
}
/** Las tres posiciones de una tríada, alrededor del centro del teclado. */
const inversionsNear = (v: number[]) => { const [a, b, d] = v; return [[a, b, d], [b, d, a + 12], a >= 67 ? [d - 12, a, b] : [d, a + 12, b + 12]] };
const ripT = (c: Ctx, m: number) => {
  const t = tone(c, '3');
  return t ? above(t.pc, m) : sUp(c, sUp(c, m));
};

export const LEFT: Record<string, Pattern> = {
  red: { n: 'Notas largas', f: c => [ev(0, 4, [c.B, c.O], 0.72)] },
  sosten: { n: 'Nota que aguanta', f: c => [ev(0, 4, [c.B, c.O], 0.72)] },
  oct: { n: 'Octavas pulsadas', f: c => [ev(0, 2, [c.B, c.O], 0.8), ev(2, 2, [c.B, c.O], 0.68)] },
  balada: {
    n: 'Balada 1–5–8',
    f: c => range(8).map(i => ev(i * 0.5, 4 - i * 0.5, [[c.B, c.P5, c.O, c.P5][i % 4]], i % 4 ? 0.5 : 0.72))
  },
  alberti: {
    n: 'Bajo Alberti',
    f: c => range(8).map(i => ev(i * 0.5, 0.5, [[c.B, c.P5, c.T3, c.P5][i % 4]], i % 4 ? 0.5 : 0.7))
  },
  oompa: {
    n: 'Bajo y acorde',
    f: c => [ev(0, 0.9, [c.B], 0.8), ev(1, 0.5, c.LC, 0.5), ev(2, 0.9, [c.B2], 0.72), ev(3, 0.5, c.LC, 0.5)]
  },
  tresillo: { n: 'Ritmo 3+3+2', f: c => [ev(0, 1.4, [c.B], 0.85), ev(1.5, 1.4, [c.P5], 0.7), ev(3, 1, [c.O], 0.75)] },
  boogie: {
    n: 'Boogie-woogie',
    f: c => [0, c.t3i, 7, 9, 10, 9, 7, c.t3i].map((o, i) => ev(i * 0.5, 0.48, [c.B + o], i % 2 ? 0.58 : 0.78))
  },
  walk: {
    n: 'Bajo caminante',
    f: c => [ev(0, 0.95, [c.B], 0.8), ev(1, 0.95, [c.T3], 0.65), ev(2, 0.95, [c.P5], 0.7), ev(3, 0.95, [c.AP], 0.68)]
  },
  pedal: { n: 'Pedal en la tónica', f: c => [ev(0, 4, [c.B, c.O], 0.7)] },
  uno: { n: 'Una nota larga', f: c => [ev(0, 4, [c.B], 0.72)] },
  quinta: { n: 'Quinta abierta', f: c => [ev(0, c.M || 4, [c.B, c.P5], 0.7)] },
  endL: { n: 'Final', f: c => [ev(0, c.M || 4, [c.B, c.P5], 0.6)] },
  amb: {
    n: 'Arpegio abierto 1–5–9',
    f: c => range(8).map(i => ev(i * 0.5, 4 - i * 0.5, [[c.B, c.P5, c.B + 14, c.P5][i % 4]], i % 4 ? 0.48 : 0.66))
  },
  oct8: { n: 'Octavas en corcheas', f: c => range(8).map(i => ev(i * 0.5, 0.45, [c.B, c.O], i === 0 || i === 3 ? 0.8 : 0.52)) },
  rock56: {
    n: 'Rock and roll 5–6',
    f: c => range(8).map(i => ev(i * 0.5, 0.45, [c.B, i % 4 < 2 ? c.P5 : c.B + 9], i % 2 ? 0.55 : 0.72))
  },
  r5: { n: 'Fundamental y quinta (6 tiempos)', f: c => [ev(0, 6, [c.B], 0.66), ev(1, 5, [c.P5], 0.55)] },
  ripL: {
    n: 'Onda: fundamental en octava',
    f: c => range(c.M || 4).flatMap(k => [ev(k, 1.5, [c.B], k ? 0.5 : 0.62), ev(k + 0.25, 1.25, [c.B + 12], 0.45)])
  },
  ripL2: {
    n: 'Onda para manos pequeñas',
    f: c => range(c.M || 4).flatMap(k => [ev(k, 1.5, [c.B], k ? 0.5 : 0.62), ev(k + 0.25, 1.25, [c.P5], 0.45)])
  },
  ripLb: { n: 'Fundamental en octava, larga', f: c => [ev(0, c.M || 4, [c.B, c.B + 12], 0.65)] },
  rioL: { n: 'Río 1–5–8 (sigue la derecha)', f: c => [ev(0, 4, [c.B], 0.7), ev(0.5, 3.5, [c.P5], 0.55), ev(1, 3, [c.O], 0.58)] },
  bloqueL: { n: 'Acorde en negras', f: c => range(4).map(i => ev(i, 0.9, [c.B, c.T3, c.P5], i % 2 ? 0.42 : 0.54)) },
  rotoL: { n: 'Acorde roto 1–3–5–3', f: c => range(8).map(i => ev(i * 0.5, 0.5, [[c.B, c.T3, c.P5, c.T3][i % 4]], i % 4 ? 0.42 : 0.58)) },
  fueraL: { n: 'Las de fuera y la de en medio', f: c => range(8).map(i => ev(i * 0.5, 0.5, i % 2 ? [c.T3] : [c.B, c.P5], i % 2 ? 0.42 : 0.52)) },
  tamborL: { n: 'Tambor: graves en 3+3+2', f: c => [0, 1.5, 3].map(t => ev(t, 0.42, [c.B, c.P5], t ? 0.68 : 0.8)) },
  triada: { n: 'Tríada larga', f: c => [ev(0, 4, [c.B, c.T3, c.P5], 0.6)] },
  relevoL: { n: 'Relevo: el bajo empieza', f: c => [ev(0, 2, [c.B, c.O], 0.7), ev(2, 2, [c.O], 0.58)] },
  escalonL: {
    n: 'Escalones 1–3–5 (sigue la derecha)',
    f: c => [ev(0, 4, [c.B], 0.68), ev(0.5, 3.5, [c.T3], 0.5), ev(1, 3, [c.P5], 0.54)]
  },
  oct332: {
    n: 'Octavas 3+3+2',
    f: c => [ev(0, 1.4, [c.B, c.O], 0.8), ev(1.5, 1.4, [c.B, c.O], 0.68), ev(3, 0.95, [c.B, c.O], 0.72)]
  },
  respiraL: { n: 'Acorde que respira (2–3–4–3)', f: c => breathe(c, [c.B, c.T3, c.P5], [-1, 0, 1, 0]).map((n, i) => ev(i, 1, n, i ? 0.46 : 0.6)) },
  espejoL: { n: 'Inversiones que suben', f: c => climb([c.B, c.T3, c.P5]).map((n, i) => ev(i, 1, n, i ? 0.46 : 0.6)) },
  pregunta: { n: 'La app pregunta', f: c => [ev(0, 4, [c.B], 0.6), ...(c.i % 4 < 2 ? melody(c, FREE) : [])] },
  none: { n: 'Nada (la tocas tú)', f: () => [] },
  valsL: { n: 'Bajo de vals', f: c => [ev(0, 0.95, [c.B], 0.78), ev(1, 0.7, c.LC, 0.42), ev(2, 0.7, c.LC, 0.4)] },
  bossaL: {
    n: 'Bajo de bossa',
    f: c => [ev(0, 1.4, [c.B], 0.74), ev(1.5, 0.45, [c.P5], 0.5), ev(2, 1.4, [c.P5], 0.66), ev(3.5, 0.45, [c.B], 0.5)]
  },
  pulso: { n: 'Quintas en negras', f: c => range(c.M).map(i => ev(i, 0.92, [c.B, c.P5], i ? 0.5 : 0.68)) }
};

export const RIGHT: Record<string, Pattern> = {
  redonda: { n: 'Acorde largo', f: c => [ev(0, 4, c.V, 0.62)] },
  bloque: { n: 'Negras en bloque', f: c => range(4).map(i => ev(i, 0.9, c.V, i % 2 ? 0.5 : 0.64)) },
  corch: { n: 'Corcheas pop-rock', f: c => range(8).map(i => ev(i * 0.5, 0.42, c.V, i % 2 ? 0.42 : i % 4 ? 0.55 : 0.66)) },
  partido: {
    n: 'Acorde partido',
    f: c => range(4).flatMap(i => [ev(i, 0.5, [c.V[0]], 0.58), ev(i + 0.5, 0.5, c.V.slice(1), 0.5)])
  },
  arpeg: {
    n: 'Arpegio',
    f: c => {
      const up = c.V.concat(c.V[0] + 12),
        s = up.concat(up.slice(1, -1).reverse());
      return range(8).map(i => ev(i * 0.5, 1, [s[i % s.length]], i % 4 ? 0.48 : 0.62));
    }
  },
  sinc: {
    n: 'Síncopa pop',
    f: c => [ev(0, 1.4, c.V, 0.66), ev(1.5, 1, c.V, 0.56), ev(3, 0.45, c.V, 0.5), ev(3.5, 0.45, c.V, 0.56)]
  },
  cont: { n: 'Contratiempo (ska, reggae)', f: c => range(4).map(i => ev(i + 0.5, 0.3, c.V, 0.56)) },
  trem: {
    n: 'Trémolo',
    f: c => {
      const C = c.V,
        a = C[0],
        b = C[C.length - 1];
      return [ev(0, 2, C, 0.62)].concat(range(8).map(k => ev(2 + k * 0.25, 0.25, [k % 2 ? b : a], k % 2 ? 0.42 : 0.48)));
    }
  },
  bord: {
    n: 'Bordadura en la nota de arriba',
    f: c => {
      const C = c.V,
        top = C[C.length - 1];
      return [
        ev(0, 4, C.slice(0, -1), 0.55),
        ev(0, 2, [top], 0.62),
        ev(2, 0.5, [sUp(c, top)], 0.5),
        ev(2.5, 0.5, [top], 0.48),
        ev(3, 0.5, [sDn(c, top)], 0.46),
        ev(3.5, 0.5, [top], 0.5)
      ];
    }
  },
  carr: {
    n: 'Carrerilla hacia el siguiente acorde',
    f: c => {
      const r = [];
      let m = c.next.rh[c.next.rh.length - 1];
      for (let k = 0; k < 4; k++) {
        m = sDn(c, m);
        r.unshift(m);
      }
      return [ev(0, 3, c.V, 0.62)].concat(r.map((x, k) => ev(3 + k * 0.25, 0.25, [x], 0.45 + k * 0.05)));
    }
  },
  sus2f: {
    n: 'Adorno sus2 (fácil)',
    f: c => {
      const C = c.V,
        r = C[0],
        s2 = sUp(c, r),
        f5 = C[2];
      return [ev(0, 0.9, C, 0.62), ev(1, 0.9, C, 0.55)].concat(
        [f5, s2, r, f5].map((m, k) => ev(2 + k * 0.5, 2 - k * 0.5, [m], k ? 0.48 : 0.55))
      );
    }
  },
  sus2r: {
    n: 'Adorno sus2 (rápido)',
    f: c => {
      const C = c.V,
        r = C[0],
        s2 = sUp(c, r),
        f5 = C[2];
      return [ev(0, 0.9, C, 0.62), ev(1, 0.9, C, 0.55)].concat(
        [f5, s2, r, f5, s2, r].map((m, k) => ev(2 + k * 0.25, 2 - k * 0.25, [m], 0.47))
      );
    }
  },
  sus2c: {
    n: 'Adorno sus2 de la tónica, arriba',
    f: c => {
      const t = above(c.seq.key.pc, 71),
        s2 = sUp(c, t),
        f5 = t + 7;
      return [ev(0, 0.9, c.V, 0.62), ev(1, 0.9, c.V, 0.55)].concat(
        [f5, s2, t, f5].map((m, k) => ev(2 + k * 0.5, 2 - k * 0.5, [m], 0.48))
      );
    }
  },
  turn: {
    n: 'Giro en el tiempo 4',
    f: c => {
      const C = c.V,
        f5 = C[2];
      return [0, 1, 2]
        .map(i => ev(i, 0.9, C, i ? 0.55 : 0.62))
        .concat([f5, sUp(c, f5), f5, sDn(c, f5)].map((m, k) => ev(3 + k * 0.25, 0.25, [m], 0.5)));
    }
  },
  hop: {
    n: 'Salto de octava',
    f: c => {
      const C = c.V;
      return [0, 1, 2].map(i => ev(i, 0.9, C, i ? 0.55 : 0.62)).concat([ev(3, 0.5, [C[0] + 12], 0.6), ev(3.5, 0.5, [C[2]], 0.5)]);
    }
  },
  bump: {
    n: 'Apoyaturas sus2 / sus4',
    f: c => {
      const C = c.V,
        r = C[0],
        f5 = C[2],
        x = c.i % 2 ? sDn(c, f5) : sUp(c, r);
      return [ev(0, 4, [r, f5], 0.6), ev(0, 0.5, [x], 0.58), ev(0.5, 3.5, [C[1]], 0.52)];
    }
  },
  cascsus: {
    n: 'Cascada de sus2',
    f: c => {
      const t = above(c.seq.key.pc, 59),
        s2 = sUp(c, t),
        f5 = t + 7;
      return [ev(0, 0.9, c.V, 0.62), ev(1, 0.9, c.V, 0.55)].concat(
        [f5 + 12, s2 + 12, t + 12, f5, s2, t].map((m, k) => ev(2 + k / 3, 2 - k / 3, [m], 0.5 - k * 0.02)).map((e, k) => ({ ...e, f: [3 - k % 3] }))
      );
    }
  },
  mix4: { n: 'Adornos variados', f: c => RIGHT[['sus2f', 'turn', 'hop', 'cascsus'][c.i % 4]].f(c) },
  tres0: {
    n: 'Tres notas sin cambio (6 tiempos)',
    f: c => {
      const a = above(c.seq.key.pc, 59),
        b = sUp(c, a),
        d = sUp(c, b);
      return [a, b, d].map((m, k) => ev(2 + k, 4 - k, [m], k ? 0.5 : 0.55));
    }
  },
  endR: { n: 'Final', f: c => c.V.map((m, k) => ev(k * 0.12, (c.M || 4) - k * 0.12, [m], 0.5)) },
  tres: {
    n: 'Tres notas (6 tiempos)',
    f: c => {
      const a = above(c.seq.key.pc, 59),
        b = sUp(c, a),
        d = sUp(c, b),
        n = c.chord.c.deg === 4 ? [a, a - 1, b] : [a, b, d];
      return n.map((m, k) => ev(2 + k, 4 - k, [m], k ? 0.5 : 0.55));
    }
  },
  q5: {
    n: 'Quintas que laten (6 tiempos)',
    f: c => {
      const a = above(c.seq.key.pc, 59),
        lo = c.chord.c.deg === 4 ? a - 1 : a,
        hi = a + 7;
      return range(12).map(k => ev(k * 0.5, 1, [k % 2 ? hi : lo], k % 2 ? 0.36 : 0.42));
    }
  },
  ter: {
    n: 'Terceras (6 tiempos)',
    f: c => {
      const a = above(c.seq.key.pc, 59),
        b = sUp(c, a),
        d = sUp(c, b),
        e = sUp(c, d),
        g = sUp(c, e),
        P =
          c.chord.c.deg === 4
            ? [
                [a - 1, b],
                [b, e],
                [a - 1, b]
              ]
            : [
                [a, d],
                [b, e],
                [d, g]
              ];
      return P.map((n, k) => ev(2 + k, 4 - k, n, 0.5));
    }
  },
  imp5: {
    n: 'Improvisa con 5 notas (6 tiempos)',
    f: c => {
      const a = above(c.seq.key.pc, 59),
        pool = [a];
      for (let k = 0; k < 4; k++) pool.push(sUp(c, pool[pool.length - 1]));
      const dom = c.chord.c.deg === 4;
      if (dom) pool.unshift(a - 1);
      const rh = c.pick([
        [
          [2, 1],
          [3, 1],
          [4, 2]
        ],
        [
          [2, 0.5],
          [2.5, 0.5],
          [3, 1],
          [4, 2]
        ],
        [
          [2, 1.5],
          [3.5, 0.5],
          [4, 1],
          [5, 1]
        ],
        [
          [1.5, 0.5],
          [2, 1],
          [3, 1],
          [4, 1],
          [5, 1]
        ],
        [
          [2, 2],
          [4, 0.5],
          [4.5, 1.5]
        ]
      ]);
      const ct = c.chord.tn.map(t => t.pc).concat(dom ? [mod(a - 1, 12)] : []);
      let k = pool.indexOf(c.mem.melody ?? -1);
      if (k < 0) k = pool.length >> 1;
      return rh.map(([t], j) => {
        if (j === rh.length - 1) {
          const ok = pool.map((_, q) => q).filter(q => ct.includes(pool[q] % 12) && (q !== k || pool.length < 2));
          if (ok.length) k = ok.reduce((b, q) => (Math.abs(q - k) < Math.abs(b - k) ? q : b), ok[0]);
        } else if (dom && !j) k = 0;
        else {
          const st = c.pick([-1, -1, 1, 1, 2, -2]);
          let n = k + st;
          if (n < 0 || n >= pool.length) n = k - st;
          k = Math.max(0, Math.min(pool.length - 1, n));
        }
        c.mem.melody = pool[k];
        return { ...ev(t, 6 - t, [pool[k]], j ? 0.48 : 0.55), f: [dom ? Math.max(1, k) : k + 1] };
      });
    }
  },
  mix6: { n: 'Variantes mezcladas (6 tiempos)', f: c => RIGHT[['tres', 'q5', 'ter', 'imp5'][c.i % 4]].f(c) },
  ripR: {
    n: 'Onda: 3ª en octava',
    f: c => {
      const t = ripT(c, c.B + 12);
      return range(c.M || 4).flatMap(k => [ev(k + 0.5, 1, [t], 0.48), ev(k + 0.75, 0.75, [t + 12], 0.5)]);
    }
  },
  ripR2: {
    n: 'Onda para manos pequeñas',
    f: c => {
      const r = c.B + 12,
        t = ripT(c, r);
      return range(c.M || 4).flatMap(k => [ev(k + 0.5, 1, [r], 0.48), ev(k + 0.75, 0.75, [t], 0.5)]);
    }
  },
  ripRb: {
    n: '3ª en octava, larga',
    f: c => {
      const t = ripT(c, c.B + 12);
      return [ev(0, c.M || 4, [t, t + 12], 0.58)];
    }
  },
  b24: { n: 'Golpes en 2 y 4', f: c => [ev(1, 0.4, c.V, 0.6), ev(3, 0.4, c.V, 0.6)] },
  rumba: {
    n: 'Rumba',
    f: c =>
      range(8).map(i => {
        const a = i === 0 || i === 3 || i === 6;
        return ev(i * 0.5, a ? 0.45 : 0.2, c.V, a ? 0.66 : 0.3);
      })
  },
  roll: {
    n: 'Acorde rodado (lo-fi)',
    f: c => {
      const r = (t: number, d: number, v: number) => c.V.map((m, k) => ({ ...ev(t + k * 0.07, d - k * 0.07, [m], v), ...(c.V.length === 4 ? { f: [[1, 2, 3, 5][k]] } : {}) }));
      return r(0, 2.4, 0.55).concat(r(2.5, 1.5, 0.48));
    }
  },
  cima: {
    n: 'Melodía en la nota de arriba',
    f: c => {
      const C = c.V;
      return [ev(0, 3, [C[C.length - 1]], 0.58), ev(3, 1, [C[C.length - 2]], 0.46)];
    }
  },
  drone8: {
    n: 'Mano quieta en corcheas',
    f: c => {
      const t = c.seq.key.pc,
        a = above(mod(t + 7, 12), 63),
        b = above(t, a),
        d = above(mod(t + 2, 12), b);
      return range(8).map(i => ev(i * 0.5, 0.5, [[a, b, d, b][i % 4]], i % 2 ? 0.45 : 0.58));
    }
  },
  drone: {
    n: 'Mano quieta',
    f: c => {
      const t = c.seq.key.pc,
        a = above(mod(t + 7, 12), 63),
        b = above(t, a),
        d = above(mod(t + 2, 12), b);
      return [a, b, d, b].map((m, i) => ev(i, 4 - i, [m], i ? 0.5 : 0.6));
    }
  },
  rio: {
    n: 'Río (sigue a la izquierda)',
    f: c => {
      const tn = c.chord.tn,
        t3 = (tn.find(t => degreeBase(t.lab) === '3') || tn[1]).pc,
        f5 = (tn.find(t => degreeBase(t.lab) === '5') || tn[2] || tn[1]).pc,
        a = above(t3, c.O),
        b = above(f5, a),
        d = above(tn[0].pc, b);
      return [ev(1.5, 2.5, [a], 0.5), ev(2, 2, [b], 0.52), ev(2.5, 1.5, [d], 0.58), ev(3, 1, [b], 0.5), ev(3.5, 0.5, [a], 0.46)];
    }
  },
  relevoR: {
    n: 'Relevo 3–5–8 (sigue al bajo)',
    f: c => {
      const r = c.O + 12,
        shape = c.chord.tn.slice(1, 3).map(t => above(t.pc, c.O));
      return [0, 2].flatMap(t => [...shape, r].map((m, k) => ev(t + (k + 1) * 0.5, 1.5 - k * 0.5, [m], 0.48 + k * 0.04)));
    }
  },
  dosfijas: {
    n: 'Dos notas fijas en corcheas',
    f: c => {
      const a = above(c.seq.key.pc, 71),
        hi = c.chord.c.deg === 3 ? a + 5 : a + 7;
      return range(8).map(i => ev(i * 0.5, 0.5, [a, hi], i % 2 ? 0.4 : i % 4 ? 0.5 : 0.58));
    }
  },
  circulo: {
    n: 'Círculos de arriba abajo',
    f: c => {
      const down = c.V.slice(-3).reverse();
      return range(7).map(i => ev(i * 0.5, i === 6 ? 1 : 0.5, [down[i % down.length]], i % 3 ? 0.48 : 0.62));
    }
  },
  tresillos: {
    n: 'Tresillos de arriba abajo',
    f: c => {
      const down = c.V.slice(-3).reverse();
      return range(12).map(i => ev(i / 3, 1 / 3, [down[i % 3]], i % 3 ? 0.42 : 0.6));
    }
  },
  fuera: { n: 'Las de fuera y la de en medio', f: c => range(8).map(i => ev(i * 0.5, 0.5, i % 2 ? c.V.slice(1, -1) : [c.V[0], c.V[c.V.length - 1]], i % 2 ? 0.44 : 0.56)) },
  subebaja: { n: 'Acorde roto: sube y baja', f: c => broken(c, 0.5) },
  ligapica: { n: 'Ligado y picado, por turnos', f: c => broken(c, c.i % 2 ? 0.16 : 0.5) },
  tamborR: { n: 'Tambor: el acorde rellena', f: c => [0.5, 1, 2, 2.5, 3.5].map(t => ev(t, 0.42, c.V, t % 1 ? 0.5 : 0.44)) },
  alterna: {
    n: 'Dos notas que se turnan (1–3)',
    f: c => {
      const r = above(c.chord.tn[0].pc, 59), t = above(c.chord.tn[1].pc, r);
      return range(8).map(i => ev(i * 0.5, 0.5, [i % 2 ? t : r], i % 2 ? 0.44 : 0.56));
    }
  },
  balancin: {
    n: 'Balancín: 3.ª arriba, 5.ª abajo',
    f: c => {
      const lo = above(c.chord.tn[2].pc, 59), hi = above(c.chord.tn[1].pc, lo);
      return range(8).map(i => ev(i * 0.5, 0.5, [i % 2 ? lo : hi], i % 2 ? 0.42 : 0.58));
    }
  },
  rebote: {
    n: 'Rebote: baja y salta a la octava',
    f: c => {
      const [r, t, f] = stack(c.chord.tn.slice(0, 3).map(x => x.pc), 60);
      return [ev(0, 0.5, [f], 0.58), ev(0.5, 0.5, [t], 0.46), ev(1, 0.5, [r], 0.5), ev(1.5, 1, [r + 12], 0.64), ev(2.5, 0.5, [f], 0.48), ev(3, 0.5, [t], 0.46), ev(3.5, 0.5, [r], 0.44)];
    }
  },
  escalonR: {
    n: 'Escalones 1–2–3–5 (sigue a la izquierda)',
    f: c => {
      const r = c.O,
        up = c.chord.tn.slice(1, 3).map(t => above(t.pc, r));
      return [r, sUp(c, r), ...up].map((m, k) => ev(1.5 + k * 0.5, 2.5 - k * 0.5, [m], 0.48 + k * 0.03));
    }
  },
  vaiven: {
    n: 'Vaivén desde el centro',
    f: c => {
      const [b, m, t] = c.V;
      return [m, b, t ?? m, b, m, b, t ?? m, b].map((x, i) => ev(i * 0.5, 0.5, [x], i % 2 ? 0.42 : 0.56));
    }
  },
  impro: { n: 'Improvisación (ejemplo)', f: c => melody(c, FREE) },
  fraseA: { n: 'Melodía', f: c => tune(c, TUNES.a) },
  fraseB: { n: 'Melodía, parte B', f: c => tune(c, TUNES.b) },
  fraseV: { n: 'Melodía con final inventado (ejemplo)', f: c => (c.chord.k % 4 < 2 ? tune(c, TUNES.a) : melody(c, FREE)) },
  improsi: { n: 'Improvisación con síncopa (ejemplo)', f: c => melody(c, OFFBEAT) },
  improt: { n: 'Improvisación en tresillos (ejemplo)', f: c => melody(c, TRIPLETS) },
  una: { n: 'Una nota por compás (ejemplo)', f: c => melody(c, [[[0, 4]], [[0, 4]], [[0, 2], [2, 2]]]) },
  responde: { n: 'Pregunta la app, respondes tú (ejemplo)', f: c => (c.i % 4 > 1 ? melody(c, FREE) : []) },
  imp3: {
    n: 'Improvisa con tres notas (6 tiempos)',
    f: c => {
      const dom = c.chord.c.deg === 4, a = above(c.seq.key.pc, 59), p = [a, sUp(c, a), sUp(c, sUp(c, a))];
      const q = dom ? [p[0] - 1, ...p.slice(0, 2)] : p.slice(0, 3);
      return melody(c, [[[2, 1], [3, 1], [4, 2]], [[2, 1.5], [3.5, 0.5], [4, 2]], [[2, 0.5], [2.5, 0.5], [3, 1], [4, 2]], [[2, 2], [4, 2]]], q).map(e => ({ ...e, f: [q.indexOf(e.n[0]) + 1] }));
    }
  },
  acomp: { n: 'Técnica a tu gusto (ejemplo)', f: c => RIGHT[c.pick(['bloque', 'partido', 'arpeg', 'alterna', 'fuera'])].f(c) },
  adorna: { n: 'Adornos a tu gusto (ejemplo)', f: c => RIGHT[c.pick(['bloque', 'bloque', 'hop', 'sus2f', 'turn'])].f(c) },
  adorna2: { n: 'Adornos con descansos (ejemplo)', f: c => RIGHT[c.i % 2 ? c.pick(['redonda', 'turn', 'sus2r', 'cascsus']) : 'redonda'].f(c) },
  respiralib: { n: 'Respira a tu gusto (ejemplo)', f: c => breathe(c, c.V, [c.pick([-1, 1, 0]), c.pick([-1, 0, 1]), c.pick([-1, 1]), 0]).map((n, i) => ({ ...ev(i, 1, n, i ? 0.5 : 0.62), ...(n.length === 3 ? { f: [1, n[1] < c.V[1] ? 2 : n[1] > c.V[1] ? 4 : 3, 5] } : {}) })) },
  posturas: {
    n: 'Posiciones a tu gusto (ejemplo)',
    f: c => {
      const all = inversionsNear(c.V), a = c.pick(all), b = c.pick(all.filter(x => x !== a));
      return [ev(0, 2, a, 0.62), ev(2, 2, b, 0.54)];
    }
  },
  vecinolib: {
    n: 'Vecinos a tu gusto (ejemplo)',
    f: c => {
      const r = c.chord.c.r.pc, near = c.V.map(m => (mod(m, 12) === r ? m : sUp(c, m)));
      return c.chord.c.deg === 3 || c.pick([0, 0, 1]) ? [ev(0, 4, c.V, 0.62)] : [ev(0, 2, c.V, 0.62), ev(2, 1, near, 0.54), ev(3, 1, c.V, 0.56)];
    }
  },
  respira: { n: 'Acorde que respira (2–3–4–3)', f: c => breathe(c, c.V, [-1, 0, 1, 0]).map((n, i) => ev(i, 1, n, i ? 0.5 : 0.62)) },
  respirap: {
    n: 'Acorde que respira, partido',
    f: c => breathe(c, c.V, [-1, 0, 1, 0]).flatMap(([r, x, f], i) => [ev(i, 0.95, [r], 0.58), ev(i + 0.5, 0.5, [x, f], 0.44)])
  },
  puente: { n: 'El puente (4–3–2–3)', f: c => breathe(c, c.V, [1, 0, -1, 0]).map((n, i) => ev(i, 1, n, i ? 0.5 : 0.62)) },
  ancla: { n: 'Acorde de casa, quieto', f: c => [ev(0, 2, home(c), 0.52), ev(2, 2, home(c), 0.44)] },
  anclarp: {
    n: 'Acorde de casa en arpegio 1–2–3–5',
    f: c => {
      const [r, t, f] = home(c), up = [r, sUp(c, r), t, f];
      return range(8).map(i => ev(i * 0.5, 0.5, [up[i % 4]], i % 4 ? 0.44 : 0.54));
    }
  },
  espejo: { n: 'Inversiones que bajan', f: c => { const [a, b, d] = climb(c.V[0] < 69 ? c.V.map(m => m + 12) : c.V); return [d, b, a, b].map((n, i) => ev(i, 1, n, i ? 0.5 : 0.62)) } },
  none: { n: 'Nada (la tocas tú)', f: () => [] },
  valsR: { n: 'Vals: acorde y eco', f: c => [ev(0, 3, [c.V[c.V.length - 1]], 0.6), ev(1, 1.8, c.V.slice(0, -1), 0.4)] },
  bossaR: {
    n: 'Bossa',
    f: c => [ev(0, 0.8, c.V, 0.54), ev(1, 0.4, c.V, 0.42), ev(2.5, 0.8, c.V, 0.54), ev(3.5, 0.45, c.V, 0.46)]
  },
  gospelR: {
    n: 'Acordes de góspel',
    f: c => [
      ev(0, 1.4, c.V, 0.62),
      ev(
        1.5,
        0.4,
        c.V.map(m => sUp(c, m)),
        0.44
      ),
      ev(2, 1.4, c.V, 0.58),
      ev(3.5, 0.45, c.V, 0.46)
    ]
  }
};

/** Patrones que suenan secos: no llevan pedal. */
export const DRY = new Set([
  'oct8',
  'tamborL',
  'tamborR',
  'ligapica',
  'rock56',
  'boogie',
  'walk',
  'oompa',
  'tresillo',
  'corch',
  'cont',
  'b24',
  'rumba',
  'sinc',
  'trem',
  'bossaL',
  'bossaR',
  'pulso'
]);
