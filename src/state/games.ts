/** Lógica de los juegos: preguntas, corrección y repaso espaciado. Sin interfaz. */
import {
  chordName, chordTones, inLetters, INVERSIONS, inversionVoicing, mod, movement, nearestVoicing, parseRoman, range, tonic, voicings, type Chord, type Tone
} from '../music/theory';
import type { GameId, GameLevel } from '../content';
import { addDays, type Item } from './store';

export type Rnd = () => number;
const pick = <T,>(a: readonly T[], r: Rnd) => a[Math.floor(r() * a.length)];
const shuffle = <T,>(a: T[], r: Rnd) => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o };

export const LEVEL_NAMES: Record<GameLevel, string> = { A: 'Básico', B: 'Medio', C: 'Avanzado' };
export const GAMES: Record<GameId, { desc: string; levels: Partial<Record<GameLevel, string>> }> = {
  construye: { desc: 'La app pide un acorde y tú pulsas sus teclas.', levels: { A: 'Mayores y menores', B: 'Con inversiones', C: 'Séptimas y sus' } },
  nombra: { desc: 'Ves unas teclas marcadas y dices qué acorde es.', levels: { A: 'Mayores y menores', B: 'Con inversiones', C: 'Séptimas y sus' } },
  oido: { desc: 'Suena un acorde sin verlo y dices de qué tipo es.', levels: { A: 'Mayor o menor', B: 'También disminuido y sus4', C: 'Séptimas' } },
  progresiones: { desc: 'Suenan cuatro acordes y reconoces la progresión.', levels: { A: 'Cuatro clásicas', B: 'Con acordes prestados' } },
  conduccion: { desc: 'Pasas de un acorde a otro moviendo la mano lo mínimo.', levels: { A: 'En tonalidades fáciles' } },
  eco: { desc: 'Suenan unas notas y las repites en el teclado.', levels: { A: 'Tres notas', B: 'Cuatro notas', C: 'Cinco, hasta la octava' } },
  cifrado: { desc: 'Lees un acorde como en internet y dices cuál es.', levels: { A: 'Letras y menores', B: 'Con # y b, y séptimas' } },
  ritmo: { desc: 'Escuchas un ritmo y lo repites con golpes.', levels: { A: 'Negras y corcheas', B: 'Con síncopa', C: 'Semicorcheas' } }
};

/* ---------- repaso espaciado (cajas de Leitner) ---------- */
const WAIT = [0, 1, 3, 7, 16, 35];
export function review(item: Item | undefined, ok: boolean, day: string): Item {
  const box = ok ? Math.min(5, (item?.box ?? 0) + 1) : 0;
  return { box, due: addDays(day, WAIT[box]), ok: (item?.ok ?? 0) + (ok ? 1 : 0), seen: (item?.seen ?? 0) + 1 };
}
/** Peso para elegir una pregunta: primero lo fallado y lo que toca repasar, luego lo nuevo. */
export function weight(item: Item | undefined, day: string): number {
  if (!item) return 3;
  if (item.box === 0) return 8;
  return item.due <= day ? 5 : 1 / item.box;
}
export function choose(keys: string[], items: Record<string, Item>, day: string, r: Rnd, avoid?: string): string {
  const pool = keys.filter(k => k !== avoid), w = pool.map(k => weight(items[k], day));
  let x = r() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x <= 0) return pool[i] }
  return pool[pool.length - 1];
}

/* ---------- preguntas ---------- */
export interface ChordQ { game: 'construye' | 'nombra'; key: string; chord: Pick<Chord, 'r' | 'q'>; inv: number; tones: Tone[]; voice: number[]; options: string[]; answer: string }
export interface EarQ { game: 'oido'; key: string; voice: number[]; options: string[]; answer: string; name: string }
export interface ProgQ { game: 'progresiones'; key: string; chords: { bass: number; voice: number[]; name: string; rom: string }[]; options: string[]; answer: string }
export interface VoiceQ { game: 'conduccion'; key: string; from: { chord: Chord; voice: number[] }; to: Chord; tones: Tone[]; best: number; solution: number[]; keyName: string }
export interface RhythmQ { game: 'ritmo'; key: string; hits: number[]; beats: 4; bpm: number }
export interface EchoQ { game: 'eco'; key: string; notes: number[] }
export interface LetterQ { game: 'cifrado'; key: string; shown: string; voice: number[]; options: string[]; answer: string }
export type Question = EchoQ | LetterQ | ChordQ | EarQ | ProgQ | VoiceQ | RhythmQ;

const EASY = [0, 7, 5, 2, 9, 4], ALL = range(12);
const QUAL: Record<GameLevel, string[]> = { A: ['maj', 'min'], B: ['maj', 'min'], C: ['maj', 'min', 'dom7', 'maj7', 'm7', 'sus4', 'sus2', 'dim'] };
const minorish = (q: string) => ['min', 'm7', 'dim', 'm7b5'].includes(q);
export function chordKeys(level: GameLevel): string[] {
  const roots = level === 'A' ? [...EASY, 10, 3] : ALL, invs = level === 'B' ? [0, 1, 2] : [0];
  return roots.flatMap(pc => QUAL[level].flatMap(q => invs.map(i => `${pc}.${q}.${i}`)));
}
const EAR: Record<GameLevel, string[]> = { A: ['maj', 'min'], B: ['maj', 'min', 'dim', 'sus4'], C: ['maj7', 'm7', 'dom7'] };
export const EAR_NAMES: Record<string, string> = { maj: 'Mayor', min: 'Menor', dim: 'Disminuido', sus4: 'Sus4', maj7: 'maj7', m7: 'm7', dom7: '7' };
export const PROG_BANK: Record<string, string> = {
  'I V vi IV': 'La del pop', 'I vi IV V': 'Años 50', 'vi IV I V': 'Pop épico', 'I IV V IV': 'Rock clásico',
  'I IV iv I': 'El iv menor', 'I bVII IV I': 'Rock con ♭VII', 'I III7 vi IV': 'Con dominante secundario', 'i bVII bVI V': 'Cadencia andaluza'
};
const PROGS: Partial<Record<GameLevel, string[]>> = { A: Object.keys(PROG_BANK).slice(0, 4), B: Object.keys(PROG_BANK).slice(4) };
/** Melodías cortas, en semitonos desde el Do central. */
const ECHOES: Record<GameLevel, string[]> = {
  A: ['0.2.4', '4.2.0', '0.4.7', '7.4.0', '0.0.4', '4.5.7', '7.5.4', '2.4.0', '4.7.4', '0.2.0', '4.2.4', '7.7.4'],
  B: ['0.2.4.7', '7.4.2.0', '4.2.0.2', '7.9.7.4', '0.4.7.9', '9.7.4.2', '4.4.2.0', '0.7.4.2', '4.7.9.7', '2.4.2.0', '7.7.9.7', '0.4.2.0'],
  C: ['0.4.7.12.7', '12.11.9.7.4', '7.12.9.7.4', '0.2.4.5.7', '4.7.12.7.4', '9.7.5.4.2', '0.7.9.7.4', '12.7.9.5.7', '0.5.4.2.0', '7.9.11.12.7']
};
const LETTERS: Record<GameLevel, string[]> = {
  A: [0, 2, 4, 5, 7, 9, 11].flatMap(p => [`${p}.maj`, `${p}.min`]),
  B: [...[10, 3, 8].map(p => `${p}.maj`), ...[6, 1, 8].map(p => `${p}.min`), ...[7, 2, 4, 9, 0].map(p => `${p}.dom7`), ...[0, 5].map(p => `${p}.maj7`), ...[9, 2, 4].map(p => `${p}.m7`)], C: []
};
/** Golpes en semicorcheas dentro de un compás de 4. */
const RHYTHMS: Record<GameLevel, number[][]> = {
  A: [[0, 4, 8, 12], [0, 4, 6, 8, 12], [0, 2, 4, 8, 12], [0, 8, 12], [0, 4, 8, 10, 12], [0, 2, 4, 6, 8, 12], [0, 4, 8, 12, 14], [0, 8, 10, 12]],
  B: [[0, 6, 12], [0, 6, 8, 14], [0, 4, 6, 10, 12], [0, 6, 10, 12], [2, 6, 10, 14], [0, 6, 12, 14], [0, 3, 6, 8, 12], [0, 4, 6, 14]],
  C: [[0, 3, 6, 10, 12], [0, 4, 7, 8, 12], [0, 2, 3, 4, 8, 12], [0, 3, 4, 8, 11, 12], [0, 1, 2, 4, 8, 12], [0, 6, 7, 8, 12], [0, 3, 6, 9, 12]]
};

export function makeQuestion(game: GameId, level: GameLevel, items: Record<string, Item>, day: string, r: Rnd, avoid?: string): Question {
  const pre = (ks: string[]) => ks.map(k => `${game}:${k}`);
  if (game === 'construye' || game === 'nombra') {
    const key = choose(pre(chordKeys(level)), items, day, r, avoid), [pc, q, inv] = key.split(':')[1].split('.');
    const chord = { r: tonic(+pc, minorish(q)), q }, tones = chordTones(chord), voice = inversionVoicing(chord, +inv);
    const answer = chordName(chord) + (level === 'B' && +inv ? `, ${INVERSIONS[+inv]}` : ''), wrong = new Set<string>();
    if (level === 'B') INVERSIONS.slice(0, 3).forEach((n, i) => wrong.add(chordName(chord) + (i ? `, ${n}` : '')));
    for (const x of QUAL[level]) wrong.add(chordName({ r: tonic(+pc, minorish(x)), q: x }));
    for (const s of [5, 7, 9]) wrong.add(chordName({ r: tonic(+pc + s, minorish(q)), q }));
    wrong.delete(answer);
    return { game, key, chord, inv: +inv, tones, voice, answer, options: shuffle([answer, ...shuffle([...wrong], r).slice(0, 3)], r) };
  }
  if (game === 'eco') {
    const key = choose(pre(ECHOES[level]), items, day, r, avoid);
    return { game, key, notes: key.split(':')[1].split('.').map(n => 60 + +n) };
  }
  if (game === 'cifrado') {
    const key = choose(pre(LETTERS[level]), items, day, r, avoid), [pc, q] = key.split(':')[1].split('.');
    const nameOf = (p: number, x: string) => chordName({ r: tonic(mod(p, 12), minorish(x)), q: x }), chord = { r: tonic(+pc, minorish(q)), q }, answer = chordName(chord), wrong = new Set<string>();
    wrong.add(nameOf(+pc, q === 'maj' || q === 'maj7' ? 'min' : 'maj'));
    for (const s of [2, 5, 7, 10, 3, 9]) wrong.add(nameOf(+pc + s, q));
    wrong.delete(answer);
    // La respuesta con la misma letra y otro apellido sale siempre: es la confusión que importa.
    const [same, ...rest] = [...wrong];
    return { game, key, shown: inLetters(answer), voice: inversionVoicing(chord, 0), answer, options: shuffle([answer, same, ...shuffle(rest, r).slice(0, 2)], r) };
  }
  if (game === 'oido') {
    const key = choose(pre(EAR[level]), items, day, r), q = key.split(':')[1];
    const chord = { r: tonic(pick(ALL, r), minorish(q)), q };
    return { game, key, voice: inversionVoicing(chord, 0), answer: EAR_NAMES[q], options: EAR[level].map(x => EAR_NAMES[x]), name: chordName(chord) };
  }
  if (game === 'progresiones') {
    const bank = PROGS[level] || PROGS.A!, key = choose(pre(bank), items, day, r), toks = key.split(':')[1], min = toks.startsWith('i ');
    const T = tonic(min ? pick([9, 2, 4], r) : pick([0, 7, 5, 2], r), min);
    let pv: number[] | null = null;
    const chords = toks.split(' ').map(t => {
      const c = parseRoman(t, T)!, tn = chordTones(c), voice: number[] = pv = nearestVoicing(tn.map(x => x.pc), pv);
      return { bass: 36 + mod(tn[0].pc, 12), voice, name: chordName(c), rom: t };
    });
    return { game, key, chords, answer: PROG_BANK[toks], options: bank.map(b => PROG_BANK[b]) };
  }
  if (game === 'conduccion') {
    const pairs = ['I IV', 'IV V', 'V I', 'I vi', 'vi IV', 'ii V', 'V vi', 'I ii', 'iii vi', 'I iii'];
    const key = choose(pre(pairs), items, day, r, avoid), [a, b] = key.split(':')[1].split(' '), T = tonic(pick([0, 7, 5], r));
    const A = parseRoman(a, T)!, B = parseRoman(b, T)!, va = inversionVoicing(A, pick([0, 1, 2], r));
    const tones = chordTones(B), pcs = tones.map(t => t.pc);
    const all = voicings(pcs).concat(voicings(pcs).map(v => v.map(x => x - 12))).sort((x, y) => movement(va, x) - movement(va, y));
    return { game, key, from: { chord: A, voice: va }, to: B, tones, best: movement(va, all[0]), solution: all[0], keyName: chordName({ r: T, q: 'maj' }) };
  }
  const bank = RHYTHMS[level], key = choose(pre(bank.map(h => h.join('.'))), items, day, r, avoid);
  return { game: 'ritmo', key, hits: key.split(':')[1].split('.').map(Number), beats: 4, bpm: level === 'C' ? 72 : 80 };
}

/* ---------- corrección ---------- */
export interface Verdict { ok: boolean; good: number[]; bad: number[]; text: string }
const names = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);

export function checkBuild(q: ChordQ, sel: number[], nameOf: (m: number) => string): Verdict {
  const v = [...sel].sort((a, b) => a - b), pcs = q.tones.map(t => t.pc), have = new Set(v.map(m => mod(m, 12)));
  const good = v.filter(m => pcs.includes(mod(m, 12))), bad = v.filter(m => !pcs.includes(mod(m, 12)));
  const missing = q.tones.filter(t => !have.has(t.pc)), label = (t: Tone) => nameOf(60 + t.pc);
  if (missing.length || bad.length) {
    const parts = [];
    if (missing.length) parts.push(`Te falta${missing.length > 1 ? 'n' : ''} ${names(missing.map(label))}.`);
    if (bad.length) parts.push(`Sobra${bad.length > 1 ? 'n' : ''} ${names([...new Set(bad.map(nameOf))])}.`);
    return { ok: false, good, bad, text: parts.join(' ') };
  }
  const low = q.tones[q.inv % q.tones.length].pc;
  if (mod(v[0], 12) !== low) return { ok: false, good, bad: [v[0]], text: `Las notas están bien, pero abajo tiene que quedar ${nameOf(60 + low)}${q.inv ? `: ${INVERSIONS[q.inv]}` : ', la nota que da nombre al acorde'}.` };
  return { ok: true, good, bad: [], text: `${q.answer}: ${names(q.tones.map(label))}.` };
}
export function checkVoice(q: VoiceQ, sel: number[], nameOf: (m: number) => string): Verdict {
  const v = [...sel].sort((a, b) => a - b), pcs = q.tones.map(t => t.pc);
  const good = v.filter(m => pcs.includes(mod(m, 12))), bad = v.filter(m => !pcs.includes(mod(m, 12))), have = new Set(v.map(m => mod(m, 12)));
  if (bad.length || pcs.some(p => !have.has(p))) return { ok: false, good, bad, text: `${chordName(q.to)} es ${names(q.tones.map(t => nameOf(60 + t.pc)))}.` };
  if (v.length !== 3) return { ok: false, good, bad: [], text: 'Usa solo tres notas, una por cada nota del acorde.' };
  const mv = movement(q.from.voice, v), st = (n: number) => `${n} semitono${n === 1 ? '' : 's'}`;
  return mv <= q.best ? { ok: true, good, bad: [], text: `Camino más corto: ${st(mv)} en total.` }
    : { ok: false, good, bad: [], text: `Es ${chordName(q.to)}, pero has movido ${st(mv)} y se puede con ${st(q.best)}.` };
}

export interface RhythmResult { ok: boolean; hits: { t: number; err: number | null }[]; extra: number; mean: number; bias: number }
/**
 * Compara golpes (en pulsos) con el patrón. Descuenta un retraso constante, que es el del
 * altavoz y la pantalla, no el de la persona: lo que se mide es la regularidad.
 */
export function checkRhythm(target: number[], taps: number[], bpm: number): RhythmResult {
  const goal = target.map(t => t / 4), ms = 60000 / bpm, free = new Set(taps.map((_, i) => i));
  const pairUp = (shift: number, lim: number) => {
    free.clear(); taps.forEach((_, i) => free.add(i));
    return goal.map(g => {
      let best = -1, d = lim;
      for (const i of free) { const e = Math.abs(taps[i] - shift - g); if (e < d) { d = e; best = i } }
      if (best < 0) return null;
      free.delete(best);
      return taps[best] - g;
    });
  };
  const first = pairUp(0, .38).filter((x): x is number => x != null).sort((a, b) => a - b);
  const median = first.length ? first[Math.floor(first.length / 2)] : 0, bias = Math.max(-.06 * bpm / 60, Math.min(.22 * bpm / 60, median));
  const errs = pairUp(bias, .34).map(e => (e == null ? null : (e - bias) * ms));
  const real = errs.filter((x): x is number => x != null), mean = real.length ? real.reduce((s, x) => s + Math.abs(x), 0) / real.length : 999;
  return { ok: real.length === goal.length && !free.size && mean < 75 && Math.max(...real.map(Math.abs)) < 150, hits: goal.map((t, i) => ({ t, err: errs[i] })), extra: free.size, mean, bias: bias * ms };
}

/** Compara el eco con lo que ha sonado. */
export function checkEcho(q: EchoQ, played: number[], nameOf: (m: number) => string): Verdict {
  const wrong = q.notes.findIndex((m, i) => played[i] !== m), all = q.notes.map(nameOf).join(', ');
  return wrong < 0 ? { ok: true, good: q.notes, bad: [], text: `${all}.` }
    : { ok: false, good: q.notes, bad: [], text: `Eran ${all}. Te has ido en la ${['primera', 'segunda', 'tercera', 'cuarta', 'quinta'][wrong]}${played[wrong] > q.notes[wrong] ? ': era más grave' : ': era más aguda'}.` };
}
