/** Notas, acordes, cifrado romano y disposición de las voces. Sin DOM ni audio. */

export interface Tone { l: number; a: number; pc: number; lab?: string }
export interface Quality { s: string; n: string; iv: number[]; st: number[]; tl: string[] }

export const mod = (x: number, n: number) => ((x % n) + n) % n;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const LETTERS = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const ACC: Record<string, string> = { '-2': '♭♭', '-1': '♭', '0': '', '1': '♯', '2': '♯♯' };
export const isBlack = (m: number) => [1, 3, 6, 8, 10].includes(mod(m, 12));

export function spell(pc: number, l: number): Tone {
  let a = mod(pc - NATURAL[l], 12);
  if (a > 6) a -= 12;
  return { l, a, pc: mod(pc, 12) };
}
export const toneName = (t: Tone) => LETTERS[t.l] + ACC[t.a];

const MAJOR_TONICS = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
const MINOR_TONICS = [[0, 0], [0, 1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0]];
export function tonic(pc: number, minor = false): Tone {
  const [l, a] = (minor ? MINOR_TONICS : MAJOR_TONICS)[mod(pc, 12)];
  return { l, a, pc: mod(pc, 12) };
}
const LETTER_OFFSET = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
/** Nombre de una nota escrita como corresponde en una tonalidad (Si♭ en Fa mayor, no La♯). */
export const spellInKey = (pc: number, key: Tone) => spell(pc, (key.l + LETTER_OFFSET[mod(pc - key.pc, 12)]) % 7);
const C = tonic(0);
export const noteName = (m: number) => toneName(spellInKey(mod(m, 12), C));

export const QUALITIES: Record<string, Quality> = {
  maj: { s: '', n: 'mayor', iv: [0, 4, 7], st: [0, 2, 4], tl: ['F', '3', '5'] },
  min: { s: 'm', n: 'menor', iv: [0, 3, 7], st: [0, 2, 4], tl: ['F', '♭3', '5'] },
  dim: { s: '°', n: 'disminuido', iv: [0, 3, 6], st: [0, 2, 4], tl: ['F', '♭3', '♭5'] },
  aug: { s: '+', n: 'aumentado', iv: [0, 4, 8], st: [0, 2, 4], tl: ['F', '3', '♯5'] },
  dom7: { s: '7', n: 'séptima de dominante', iv: [0, 4, 7, 10], st: [0, 2, 4, 6], tl: ['F', '3', '5', '♭7'] },
  maj7: { s: 'maj7', n: 'séptima mayor', iv: [0, 4, 7, 11], st: [0, 2, 4, 6], tl: ['F', '3', '5', '7'] },
  m7: { s: 'm7', n: 'menor con séptima', iv: [0, 3, 7, 10], st: [0, 2, 4, 6], tl: ['F', '♭3', '5', '♭7'] },
  m7b5: { s: 'm7♭5', n: 'semidisminuido', iv: [0, 3, 6, 10], st: [0, 2, 4, 6], tl: ['F', '♭3', '♭5', '♭7'] },
  sus2: { s: 'sus2', n: 'suspendido de 2.ª', iv: [0, 2, 7], st: [0, 1, 4], tl: ['F', '2', '5'] },
  sus4: { s: 'sus4', n: 'suspendido de 4.ª', iv: [0, 5, 7], st: [0, 3, 4], tl: ['F', '4', '5'] },
  add9: { s: 'add9', n: 'con 9.ª añadida', iv: [0, 2, 4, 7], st: [0, 1, 2, 4], tl: ['F', '9', '3', '5'] },
  six: { s: '6', n: 'con 6.ª', iv: [0, 4, 7, 9], st: [0, 2, 4, 5], tl: ['F', '3', '5', '6'] },
  p5: { s: '5', n: 'de quinta (sin 3.ª)', iv: [0, 7], st: [0, 4], tl: ['F', '5'] },
  madd9: { s: 'm(add9)', n: 'menor con 9.ª añadida', iv: [0, 2, 3, 7], st: [0, 1, 2, 4], tl: ['F', '9', '♭3', '5'] }
};
export const INTERVAL_NAMES: Record<string, string> = {
  F: 'fundamental', '3': '3.ª mayor', '♭3': '3.ª menor', '5': '5.ª justa', '♭5': '5.ª disminuida', '♯5': '5.ª aumentada',
  '7': '7.ª mayor', '♭7': '7.ª menor', '2': '2.ª mayor', '4': '4.ª justa', '9': '9.ª', '6': '6.ª mayor'
};

export interface Chord {
  r: Tone; q: string; bass?: string | null; ext?: boolean;
  tok: string; deg: number; acc: number;
}
export const degreeBase = (lab?: string) => (lab || '').replace(/[♭♯]/g, '');
export function chordTones(ch: Pick<Chord, 'r' | 'q'>): Tone[] {
  const q = QUALITIES[ch.q], root = mod(NATURAL[ch.r.l] + ch.r.a, 12);
  return q.iv.map((iv, i) => ({ ...spell(root + iv, (ch.r.l + q.st[i]) % 7), lab: q.tl[i] }));
}
export function bassTone(ch: Pick<Chord, 'r' | 'q' | 'bass'>, tones = chordTones(ch)): Tone {
  return (ch.bass && tones.find(t => degreeBase(t.lab) === ch.bass)) || tones[0];
}
export function chordName(ch: Pick<Chord, 'r' | 'q' | 'bass'>): string {
  const tn = chordTones(ch), b = bassTone(ch, tn);
  return toneName(ch.r) + QUALITIES[ch.q].s + (b !== tn[0] ? '/' + toneName(b) : '');
}
/** Nombre hablado: «Do mayor», «La menor con séptima». */
export const chordLong = (ch: Pick<Chord, 'r' | 'q'>) => `${toneName(ch.r)} ${QUALITIES[ch.q].n}`;
export const nameInChord = (m: number, tones: Tone[], key: Tone = C) => {
  const t = tones.find(x => x.pc === mod(m, 12));
  return t ? toneName(t) : toneName(spellInKey(mod(m, 12), key));
};

export const INVERSIONS = ['estado fundamental', '1.ª inversión', '2.ª inversión', '3.ª inversión'];
/** Inversión según la nota más grave; -1 si no es ninguna de las cuatro. */
export function inversionOf(v: number[], tn: Tone[]): number {
  const t = tn.find(x => x.pc === mod(v[0], 12));
  if (!t || t === tn[0]) return 0;
  const i = ['3', '5', '7'].indexOf(degreeBase(t.lab));
  return i < 0 ? -1 : i + 1;
}
export function inversionName(v: number[], tn: Tone[]): string {
  const i = inversionOf(v, tn);
  if (i >= 0) return INVERSIONS[i];
  const t = tn.find(x => x.pc === mod(v[0], 12))!;
  return `con la ${INTERVAL_NAMES[t.lab!]} abajo`;
}

const DEGREES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const ROMAN = /^([b#]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(°|ø|\+)?(maj7|7|sus2|sus4|add9|6|5)?(?:\/([357]))?$/;

/** Lee un grado (`vi`, `bVII`, `V7/3`) en una tonalidad. Devuelve null si no es válido. */
export function parseRoman(tok: string, key: Tone): Chord | null {
  const m = ROMAN.exec(tok);
  if (!m) return null;
  const acc = m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0;
  const upper = m[2] === m[2].toUpperCase(), deg = DEGREES.indexOf(m[2].toUpperCase()), x = m[4];
  let q = upper ? 'maj' : 'min';
  if (m[3] === '°') q = 'dim'; else if (m[3] === 'ø') q = 'm7b5'; else if (m[3] === '+') q = 'aug';
  if (x === '7') q = upper ? 'dom7' : q === 'dim' ? 'm7b5' : 'm7';
  else if (x === 'maj7') q = 'maj7';
  else if (x) q = ({ sus2: 'sus2', sus4: 'sus4', add9: 'add9', '6': 'six', '5': 'p5' } as Record<string, string>)[x];
  return {
    r: spell(key.pc + MAJOR[deg] + acc, (key.l + deg) % 7), q, bass: m[5] || null,
    ext: !!x || q === 'm7b5' || q === 'aug', tok, deg, acc
  };
}
export const romanText = (t: string) => t.replace(/^b/, '♭').replace(/^#/, '♯').replace(/\/(\d)$/, '/$1.ª');

export type Color = 'tri' | 'sept' | 'pop' | 'amb';
export function colorize(c: Chord, color?: Color): Chord {
  if (c.ext || !color || color === 'tri') return c;
  let q = c.q;
  if (color === 'sept') q = q === 'maj' ? (c.deg === 4 && c.acc === 0 ? 'dom7' : 'maj7') : q === 'min' ? 'm7' : q === 'dim' ? 'm7b5' : q;
  else if (color === 'pop') q = q === 'maj' ? 'add9' : q === 'min' ? 'm7' : q === 'dim' ? 'm7b5' : q;
  else q = q === 'maj' ? 'add9' : q === 'min' ? 'madd9' : q === 'dim' ? 'm7b5' : q;
  return { ...c, q };
}

/* ---------- disposición de las voces ---------- */
const LOW = 60, HIGH = 82, CENTER = 68;
const rotate = <T,>(a: T[], k: number) => a.slice(k).concat(a.slice(0, k));
/** Primera nota con clase `pc` por encima de `m`. */
export const above = (pc: number, m: number) => m + 1 + mod(pc - (m + 1), 12);
export function stack(pcs: number[], from: number): number[] {
  const out: number[] = [];
  let c = from - 1;
  for (const pc of pcs) { c = above(pc, c); out.push(c); }
  return out;
}
export function movement(a: number[], b: number[]): number {
  if (a.length === b.length) return a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0);
  const near = (x: number, arr: number[]) => Math.min(...arr.map(y => Math.abs(x - y)));
  return b.reduce((s, x) => s + near(x, a), 0) + a.reduce((s, x) => s + near(x, b), 0) * .5;
}
export function voicings(pcs: number[]): number[][] {
  return pcs.flatMap((_, k) => [LOW, LOW + 12].map(s => stack(rotate(pcs, k), s))).filter(v => v[v.length - 1] <= HIGH);
}
const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
/** La disposición que menos mueve la mano desde el acorde anterior, sin alejarse del centro. */
export function nearestVoicing(pcs: number[], prev: number[] | null): number[] {
  let best: number[] = stack(pcs, LOW), cost = Infinity;
  for (const v of voicings(pcs)) {
    const c = (prev ? movement(prev, v) : 0) + .25 * Math.abs(mean(v) - CENTER);
    if (c < cost) { cost = c; best = v; }
  }
  return best;
}
export function nearestBass(pc: number, prev: number | null, lo = 38, hi = 52): number {
  const mid = (lo + hi) / 2;
  let best = lo, cost = Infinity;
  for (let m = lo; m <= hi; m++) if (mod(m, 12) === pc) {
    const d = prev == null ? Math.abs(m - mid) : Math.abs(m - prev) + .1 * Math.abs(m - mid);
    if (d < cost) { cost = d; best = m; }
  }
  return best;
}
export const inversionVoicing = (ch: Pick<Chord, 'r' | 'q'>, inv: number) => {
  const pcs = chordTones(ch).map(t => t.pc);
  return stack(rotate(pcs, Math.min(inv, pcs.length - 1)), LOW);
};

const LETTER: Record<string, string> = { Do: 'C', Re: 'D', Mi: 'E', Fa: 'F', Sol: 'G', La: 'A', Si: 'B' };
/** Un acorde en cifrado inglés, como en las hojas de internet: Fa♯m → F#m. */
export const inLetters = (name: string) => name.replace(/(^|\/)(Do|Re|Mi|Fa|Sol|La|Si)([♯♭]?)/g, (_, a: string, n: string, x: string) => a + LETTER[n] + (x === '♯' ? '#' : x ? 'b' : '')).replace('°', 'dim');
