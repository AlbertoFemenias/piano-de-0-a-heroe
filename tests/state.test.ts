import { describe, expect, test } from 'vitest';
import { ALL_STEPS, LEVELS, pieceOf, type GameId, type GameLevel } from '../src/content';
import { addDays, blank, completeStep, replaceState, saveTempo, state, exportCode, fromLegacy, importCode, normalize, streakOf } from '../src/state/store';
import { checkBuild, checkRhythm, checkVoice, chordKeys, GAMES, makeQuestion, review, weight, type ChordQ, type VoiceQ } from '../src/state/games';
import { gameFor, nextStep, sessionFor } from '../src/state/session';
import { noteName } from '../src/music/theory';
import { seeded } from '../src/music/sequence';

const doneUpTo = (n: number) => ({ ...blank(), started: true, done: Object.fromEntries(ALL_STEPS.filter(s => s.level.n < n).map(s => [s.step.id, '2026-01-01'])) });

describe('estado', () => {
  test('racha: cuenta hacia atrás y no se rompe si hoy aún no has tocado', () => {
    expect(streakOf({ '2026-02-28': 1, '2026-03-01': 0, '2026-03-02': 5 }, '2026-03-02')).toBe(3);
    expect(streakOf({ '2026-03-01': 5 }, '2026-03-02')).toBe(1);
    expect(streakOf({ '2026-02-27': 5 }, '2026-03-02')).toBe(0);
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
  });
  test('copia de seguridad de ida y vuelta', () => {
    const s = { ...doneUpTo(3), jams: [{ id: 'a', name: 'Lluvia ♭', cfg: { custom: 'I IV', key: 0, lh: 'red', rh: 'arpeg', bpm: 70 }, at: '2026-01-01' }] };
    expect(importCode(exportCode(s))).toEqual(s);
    expect(importCode('hola')).toBeNull(); expect(importCode(exportCode(s).slice(0, -9))).toBeNull();
  });
  test('un estado incompleto se completa y uno ajeno se rechaza', () => {
    expect(normalize({ v: 2, done: null, settings: { volume: .2 } })?.settings).toMatchObject({ volume: .2, instrument: 'grand' });
    expect(normalize({ v: 1 })).toBeNull(); expect(normalize('x')).toBeNull();
  });
  test('trae el progreso de la primera versión', () => {
    const s = fromLegacy({ tr: { ck: { impro: 1, inventado: 1 }, cd: { curso1: { 0: true }, n1: { 1: true } } }, days: ['2026-01-02', 'mal'] })!;
    expect(Object.keys(s.done).sort()).toEqual(['curso1-0', 'impro', 'semitono']); expect(Object.keys(s.days)).toEqual(['2026-01-02']);
    expect(fromLegacy({})).toBeNull();
  });
});

describe('sesión de hoy', () => {
  test('el último paso de la ruta no sale dos veces en la misma sesión', () => {
    const last = ALL_STEPS[ALL_STEPS.length - 1].step.id, s = doneUpTo(99), done = { ...s.done }; delete done[last];
    const ids = sessionFor({ ...s, done, session: { date: '2026-01-05', ids: [last] } }, '2026-01-05').map(i => i.id);
    expect(ids.filter(i => i === last).length).toBe(1);
  });
  test('el primer día es solo tocar', () => {
    const it = sessionFor({ ...blank(), started: true }, '2026-01-05');
    expect(it.map(i => i.role)).toEqual(['new', 'new']); expect(it[0].id).toBe('impro');
  });
  test('el calentamiento recuerda a qué tempo salió', () => {
    const s = doneUpTo(6), w = sessionFor(s, '2026-01-05')[0], id = w.id.replace('warm-', '');
    expect(sessionFor({ ...s, tempos: { [id]: { last: 41, best: 41 } } }, '2026-01-05')[0].reason).toMatch(/41 ppm/);
  });
  test('repasar un paso hecho no cambia por dónde vas', () => {
    const s = doneUpTo(6); replaceState({ ...s, last: 'curso1-4' }); completeStep('impro');
    expect(state.value.last).toBe('curso1-4'); expect(nextStep(state.value)?.level.n).toBe(7);
    saveTempo('impro', 60); saveTempo('impro', 50); expect(state.value.tempos.impro).toEqual({ last: 50, best: 60 });
  });
  test('después: calentar, novedad, entrenar y tocar por gusto', () => {
    const it = sessionFor(doneUpTo(6), '2026-01-05');
    expect(it.map(i => i.role)).toEqual(['warmup', 'new', 'new', 'train', 'free']); expect(new Set(it.map(i => i.id)).size).toBe(it.length);
  });
  test('no cambia a media sesión al completar pasos', () => {
    const s = doneUpTo(6), a = sessionFor(s, '2026-01-05'), first = a.find(i => i.role === 'new')!.id;
    const b = sessionFor({ ...s, done: { ...s.done, [first]: '2026-01-05' }, last: first, session: { date: '2026-01-05', ids: [first] } }, '2026-01-05');
    expect(b.map(i => i.id)).toEqual(a.map(i => i.id));
  });
  test('lo que casi salía vuelve otro día, y no el mismo', () => {
    const s = { ...doneUpTo(6), feel: { 'curso2-1': { g: 2 as const, at: '2026-01-04' }, impro: { g: 3 as const, at: '2026-01-01' } } };
    expect(sessionFor(s, '2026-01-05').find(i => i.role === 'review')?.route).toBe('paso-curso2-1');
    expect(sessionFor(s, '2026-01-04').some(i => i.role === 'review')).toBe(false);
  });
  test('con toda la ruta hecha sigue habiendo sesión', () => {
    const s = doneUpTo(28); expect(nextStep(s)).toBeNull();
    expect(sessionFor(s, '2026-01-05').map(i => i.role)).toEqual(['warmup', 'train', 'free']);
  });
  test('si empiezas más adelante, continúa desde ahí', () => {
    expect(nextStep({ ...blank(), last: pieceOf(LEVELS[4]).id })?.level.n).toBe(6);
  });
  test('el juego del día existe siempre', () => {
    for (let l = 1; l <= 27; l++) for (let d = 1; d < 29; d++) { const g = gameFor(l, `2026-01-${String(d).padStart(2, '0')}`); expect(GAMES[g.game].levels[g.level]).toBeTruthy() }
  });
});

describe('juegos', () => {
  test('mil preguntas: la respuesta está entre las opciones y no hay repetidas', () => {
    const r = seeded(7);
    for (const g of Object.keys(GAMES) as GameId[]) for (const l of Object.keys(GAMES[g].levels) as GameLevel[]) for (let i = 0; i < 80; i++) {
      const q = makeQuestion(g, l, {}, '2026-01-01', r);
      if ('options' in q) { expect(q.options).toContain(q.answer); expect(new Set(q.options).size).toBe(q.options.length); expect(q.options.length).toBeGreaterThan(1) }
      if (q.game === 'construye') expect(checkBuild(q as ChordQ, q.voice, noteName).ok).toBe(true);
      if (q.game === 'conduccion') { expect(checkVoice(q as VoiceQ, q.solution, noteName).ok).toBe(true); expect(Math.min(...q.solution)).toBeGreaterThanOrEqual(48) }
      if (q.game === 'ritmo') expect(checkRhythm(q.hits, q.hits.map(h => h / 4), q.bpm).ok).toBe(true);
    }
  });
  test('la corrección dice qué falta y qué sobra', () => {
    const q = { ...(makeQuestion('construye', 'A', {}, '2026-01-01', seeded(1)) as ChordQ) };
    const v = checkBuild(q, [...q.voice.slice(0, 2), q.voice[2] + 1], noteName);
    expect(v.ok).toBe(false); expect(v.text).toMatch(/Te falta .+ Sobra /);
  });
  test('el ritmo perdona un retraso constante pero no la irregularidad', () => {
    const t = [0, 4, 6, 8, 12], at = (f: (i: number) => number) => t.map((x, i) => x / 4 + f(i));
    expect(checkRhythm(t, at(() => .12), 80).ok).toBe(true);
    expect(checkRhythm(t, at(i => (i % 2 ? .16 : -.12)), 80).ok).toBe(false);
    expect(checkRhythm(t, at(() => 0).slice(1), 80).ok).toBe(false);
    expect(checkRhythm(t, [...at(() => 0), 2.5], 80).ok).toBe(false);
  });
  test('repaso espaciado', () => {
    let i = review(undefined, true, '2026-01-01'); expect(i).toMatchObject({ box: 1, due: '2026-01-02' });
    i = review(i, true, '2026-01-02'); expect(i.due).toBe('2026-01-05');
    i = review(i, false, '2026-01-05'); expect(i.box).toBe(0); expect(weight(i, '2026-01-05')).toBeGreaterThan(weight(undefined, '2026-01-05'));
    expect(chordKeys('B').length).toBe(72);
  });
});
