import { describe, expect, test } from 'vitest';
import { chordName, chordTones, inversionName, nearestVoicing, noteName, parseRoman, spellInKey, tonic, toneName, movement } from '../src/music/theory';
import { buildSequence, hasFill, keyRange, notesOf, swingTime } from '../src/music/sequence';
import { ALL_STEPS } from '../src/content';
import { addFingers, handShape } from '../src/music/fingers';
import { LEFT, RIGHT } from '../src/music/patterns';
import { PROGRESSIONS } from '../src/music/progressions';
import { GROOVES, grooveHits } from '../src/audio/drums';

const names = (roman: string, pc: number, min = false) => roman.split(' ').map(t => chordName(parseRoman(t, tonic(pc, min))!)).join(' ');

describe('teoría', () => {
  test('escribe cada nota como toca en su tonalidad', () => {
    expect(toneName(spellInKey(10, tonic(5)))).toBe('Si♭');
    expect(toneName(spellInKey(6, tonic(7)))).toBe('Fa♯');
    expect(noteName(70)).toBe('Si♭');
  });
  test('grados a acordes', () => {
    expect(names('I V vi IV', 0)).toBe('Do Sol Lam Fa');
    expect(names('I V vi IV', 7)).toBe('Sol Re Mim Do');
    expect(names('i bVII bVI V', 9, true)).toBe('Lam Sol Fa Mi');
    expect(names('ii7 V7 Imaj7', 5)).toBe('Solm7 Do7 Famaj7');
    expect(names('I V/3 bVII', 0)).toBe('Do Sol/Si Si♭');
    expect(parseRoman('H7', tonic(0))).toBeNull();
  });
  test('inversiones y movimiento mínimo', () => {
    const fa = chordTones(parseRoman('IV', tonic(0))!);
    const v = nearestVoicing(fa.map(t => t.pc), [60, 64, 67]);
    expect(v).toEqual([60, 65, 69]);
    expect(inversionName(v, fa)).toBe('2.ª inversión');
    expect(movement([60, 64, 67], v)).toBe(3);
  });
});

describe('dedos', () => {
  test('acordes como en los libros', () => {
    const R = (...m: number[]) => handShape(m, 'R')!.join(''), L = (...m: number[]) => handShape(m, 'L')!.join('');
    expect([R(60, 64, 67), R(64, 67, 72), R(67, 72, 76), R(65, 69, 72, 76), R(62, 64, 65)]).toEqual(['135', '125', '135', '1235', '123']);
    expect([L(48, 52, 55), L(52, 55, 60), L(55, 60, 64), L(48, 55, 60), L(48, 55, 62), L(48, 60), L(48, 55, 57)]).toEqual(['531', '531', '521', '521', '521', '51', '521']);
  });
  const fing = (id: string, seed = 1) => { const m = ALL_STEPS.find(x => x.step.id === id)!.step.music!, q = buildSequence(m); return { q, n: notesOf(q, m, seed) } };
  test('los dedos en pantalla son los que pide el texto', () => {
    const r = (id: string, ci: number, seed = 1) => fing(id, seed).n.filter(n => n.h === 'R' && n.ci === ci);
    for (let ci = 0; ci < 4; ci++) expect(r('curso2-8', ci).filter(n => n.t % 4 >= 2).map(n => n.f).join('')).toBe('321321');
    for (let ci = 0; ci < 4; ci++) expect(r('formabaja', ci).slice(0, 4).map(n => n.f).join('')).toBe('1235');
    for (let seed = 1; seed < 40; seed++) for (const n of fing('curso1-7', seed).n) if (n.h === 'R') expect(n.f).toBe(n.label === 'Do♯' ? 1 : ['Re', 'Mi', 'Fa', 'Sol', 'La'].indexOf(n.label) + 1);
  });
  test('al improvisar en una posición, cada tecla conserva su dedo toda la vuelta', () => {
    for (const id of ['libre2', 'libre7', 'libre8', 'libre9', 'libre15', 'libre17']) for (let seed = 1; seed < 40; seed++) {
      const by = new Map<number, Set<number>>();
      for (const n of fing(id, seed).n) if (n.h === 'R') (by.get(n.m) || by.set(n.m, new Set()).get(n.m)!).add(n.f!);
      for (const [m, f] of by) expect(f.size, `${id} ${m}`).toBe(1);
    }
  });
  test('las octavas a la vez van con pulgar y meñique', () => {
    for (const { step } of ALL_STEPS) if (step.music) {
      const g = new Map<string, { m: number; f?: number }[]>();
      for (const n of fing(step.id).n) { const k = n.t.toFixed(3) + n.h; (g.get(k) || g.set(k, []).get(k)!).push(n) }
      for (const ns of g.values()) { ns.sort((a, b) => a.m - b.m); const a = ns[0], b = ns[ns.length - 1]; if (b.m - a.m === 12) expect([a.f, b.f].sort().join(''), step.id).toBe('15') }
    }
  });
  test('cada nota tiene dedo y dos notas a la vez nunca comparten dedo', () => {
    for (const lh of Object.keys(LEFT)) for (const rh of Object.keys(RIGHT)) for (const key of [0, 6]) {
      const cfg = { custom: 'I vi IV V7', key, lh, rh, bpm: 80, fills: ['casc'] as never }, ns = notesOf(buildSequence(cfg), cfg);
      expect(ns.filter(n => !(n.f! >= 1 && n.f! <= 5)), lh + rh).toEqual([]);
      for (const a of ns) for (const b of ns) if (a !== b && a.h === b.h && a.ci === b.ci && Math.abs(a.t - b.t) < 1e-6 && a.m !== b.m) expect(a.f, `${lh} ${rh} ${a.m} ${b.m}`).not.toBe(b.f);
    }
  });
  test('una escala pasa el pulgar', () => {
    const ns = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77].map((m, i) => ({ m, t: i / 2, h: 'R' as const, ci: 0, f: 0 }));
    addFingers(ns); expect(ns.filter(n => n.f === 1).length).toBeGreaterThan(1);
    for (let i = 1; i < ns.length; i++) expect(ns[i].f).not.toBe(ns[i - 1].f);
  });
});

describe('secuencias', () => {
  test('todos los patrones dan notas dentro del teclado y sin duraciones raras', () => {
    for (const [lh] of Object.entries(LEFT)) for (const [rh] of Object.entries(RIGHT)) for (const meter of [3, 4, 6]) {
      const cfg = { custom: 'I vi IV V7', key: 11, lh, rh, bpm: 80, meter, fills: ['crom', 'casc'] as never };
      const seq = buildSequence(cfg);
      expect(seq.length).toBe(4 * meter);
      // Una sola comprobación por combinación: son decenas de miles de notas.
      const bad = notesOf(seq, cfg).filter(n => !(n.m >= 28 && n.m <= 103 && n.d > 0 && n.t >= 0 && n.t < seq.length && n.t + n.d <= seq.length + .06));
      expect(bad, `${lh} ${rh} ${meter}`).toEqual([]);
    }
  });
  test('la misma semilla repite la improvisación y otra la cambia', () => {
    const cfg = { prog: 'pop4', key: 0, lh: 'balada', rh: 'impro', bpm: 76 }, s = buildSequence(cfg);
    const k = (n: number) => notesOf(s, cfg, n).map(x => x.m).join();
    expect(k(3)).toBe(k(3)); expect(k(3)).not.toBe(k(4));
  });
  test('los rellenos caen al final de cada vuelta', () => {
    const s = buildSequence({ prog: 'jazz', key: 0, lh: 'red', rh: 'redonda', bpm: 80, fills: ['gosp'] });
    expect(s.chords.map((_, i) => hasFill(s, i))).toEqual([false, false, true]);
  });
  test('un arreglo termina en su acorde final', () => {
    const s = buildSequence({ prog: 'pop4', key: 0, lh: 'red', rh: 'redonda', bpm: 80, end: 'I', arr: [{ lab: 'A', lh: 'red', rh: 'arpeg', n: 2 }] });
    expect(s.chords.length).toBe(9); expect(s.ends).toBe(true); expect(s.chords[8].sec).toBe('Final');
  });
  test('todas las progresiones se leen enteras', () => {
    for (const p of PROGRESSIONS) expect(buildSequence({ prog: p.id, key: p.k, lh: p.lh, rh: p.rh, bpm: p.bpm }).chords.length).toBe(p.r.split(' ').length);
  });
  test('swing', () => {
    expect(swingTime(1.5, 0)).toBe(1.5); expect(swingTime(1.5, 1 / 3)).toBeCloseTo(1.667, 2); expect(swingTime(2, 1 / 3)).toBe(2);
  });
  test('rango del teclado', () => {
    const [lo, hi] = keyRange([{ m: 62 }, { m: 65 }]);
    expect(lo).toBeLessThanOrEqual(62); expect(hi - lo + 1).toBeGreaterThanOrEqual(24);
  });
  test('los ritmos de batería tienen la longitud de su compás', () => {
    for (const [id, g] of Object.entries(GROOVES)) {
      for (const row of Object.values(g.rows)) expect(row!.length, id).toBe(g.meter * 4);
      expect(grooveHits(id, g.meter).length).toBeGreaterThan(0); expect(grooveHits(id, 5)).toEqual([]);
    }
  });
  test('acordes de paso: duraciones propias, compases enteros y bajo que aguanta', () => {
    const cfg = { custom: 'I IV/5 I V', durs: [2, 1, 1, 4], key: 0, voic: 'smooth' as const, lh: 'sosten', rh: 'redonda', bpm: 72 }, seq = buildSequence(cfg);
    expect(seq.length).toBe(8); expect(seq.chords.map(c => c.name)).toEqual(['Do', 'Fa/Do', 'Do', 'Sol']);
    const low = notesOf(seq, cfg).filter(n => n.h === 'L' && n.t < 4); expect(low).toHaveLength(2); expect(low[0].d).toBeCloseTo(4);
  });
});
