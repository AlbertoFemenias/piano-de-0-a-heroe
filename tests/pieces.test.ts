import { describe, expect, test } from 'vitest';
import { ALL_STEPS, LEVELS, PATTERNS, stepById } from '../src/content';
import { missing, opened, partOpen, pieceById, PIECES, progressOf } from '../src/content/pieces';
import { VIDEOS, videoFor } from '../src/content/videos';
import { buildSequence, notesOf } from '../src/music/sequence';
import { sessionFor } from '../src/state/session';
import { blank, normalize } from '../src/state/store';

const upTo = (n: number) => ({ ...blank(), started: true, done: Object.fromEntries(ALL_STEPS.filter(x => x.level.n <= n).map(x => [x.step.id, '2026-01-01'])) });

describe('piezas', () => {
  test('todas suenan y sus partes tienen nombre', () => {
    expect(new Set(PIECES.map(p => p.id)).size).toBe(PIECES.length);
    for (const p of PIECES) { const s = buildSequence(p.music); expect(notesOf(s, p.music).length, p.id).toBeGreaterThan(0); for (const x of p.parts) expect(x.lab, p.id).toBeTruthy() }
  });
  test('no hace falta acabar la ruta: se abren poco a poco y al final están todas', () => {
    const open = (n: number) => PIECES.filter(p => progressOf(upTo(n), p).open > 0).length, whole = (n: number) => PIECES.filter(p => { const x = progressOf(upTo(n), p); return x.open === x.total }).length;
    expect(open(1)).toBeGreaterThanOrEqual(1); expect(open(5)).toBeGreaterThanOrEqual(6); expect(whole(5)).toBeGreaterThanOrEqual(3); expect(whole(12)).toBeGreaterThanOrEqual(8);
    expect(whole(LEVELS.length)).toBe(PIECES.length);
  });
  test('aprender una técnica suelta abre partes, sin pasar por los niveles anteriores', () => {
    const a = { ...blank(), done: { 'curso2-0': 'x' } }, b = { ...a, done: { ...a.done, texarpeg: 'x' } };
    expect(opened(a, b).some(x => x.piece.id === 'texp' && x.part.lab === 'Estrofa')).toBe(true);
    const p = pieceById('texp')!, i = p.parts.findIndex(x => x.lab === 'Estribillo');
    expect(partOpen(b, p, i)).toBe(false); expect(missing(b, p, i)[0].step).toBe('texcorch');
  });
  test('la sesión de hoy propone una parte abierta', () => {
    const it = sessionFor(upTo(4), '2026-01-06').find(x => x.role === 'free')!; expect(it.route).toMatch(/^pieza-/); expect(pieceById(it.route.slice(6))).toBeTruthy();
  });
  test('un progreso anterior al orden nuevo sigue por el primer paso sin hacer', () => {
    const s = normalize({ v: 2, started: true, done: { impro: 'x' }, last: 'curso2-5' })!; expect(s.last).toBeNull(); expect(s.done.impro).toBe('x'); expect(s.parts).toEqual({});
  });
});
describe('vídeos', () => {
  test('cada ficha enlaza con cosas que existen', () => {
    expect(new Set(VIDEOS.map(v => v.yt)).size).toBe(VIDEOS.length);
    for (const v of VIDEOS) {
      expect(v.yt).toMatch(/^[\w-]{11}$/); expect(stepById(v.ready), v.title).toBeTruthy(); for (const x of v.steps) { expect(stepById(x), x).toBeTruthy(); expect(videoFor(x)).toBe(v) }
      if (v.pattern) expect(PATTERNS.some(p => p.id === v.pattern)).toBe(true); if (v.piece) expect(pieceById(v.piece)).toBeTruthy();
    }
    for (const p of PATTERNS) if (p.source) expect(VIDEOS.some(v => p.source!.url.endsWith(v.yt)), p.id).toBe(true);
  });
});
