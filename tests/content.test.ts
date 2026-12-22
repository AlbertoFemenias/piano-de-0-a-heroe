import { describe, expect, test } from 'vitest';
import { ALL_STEPS, CHAPTERS, GLOSSARY, LEVELS, PATTERNS, pieceOf, STYLES, type Block, type Example } from '../src/content';
import { lessonOf, sheetFor, SHEETS, wayName } from '../src/content/sheets';
import { LEFT, RIGHT } from '../src/music/patterns';
import { buildSequence, notesOf, type MusicConfig } from '../src/music/sequence';
import { chordName, parseRoman, tonic } from '../src/music/theory';
import { GAMES } from '../src/state/games';
import legacy from '../src/state/legacy-steps.json';

const examples = (b: Block[]): Example[] => b.flatMap(x => ('ex' in x ? x.ex : 'li' in x ? x.li.flatMap(l => l.ex || []) : []));
function valid(cfg: MusicConfig, where: string) {
  for (const s of [{ lh: cfg.lh, rh: cfg.rh }, ...(cfg.arr || [])]) { expect(LEFT[s.lh], `${where} izq ${s.lh}`).toBeTruthy(); expect(RIGHT[s.rh], `${where} der ${s.rh}`).toBeTruthy() }
  if (cfg.custom) for (const t of cfg.custom.split(' ')) expect(parseRoman(t, tonic(0)), `${where} ${t}`).toBeTruthy();
  notesOf(buildSequence(cfg), cfg);
}
const texts = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : []);

describe('contenido', () => {
  test('17 niveles; cada uno acaba en su pieza', () => {
    expect(LEVELS.map(l => l.n)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    for (const l of LEVELS) expect(pieceOf(l).kind, l.title).toBe('piece');
  });
  test('identificadores únicos y sin caracteres raros', () => {
    const ids = ALL_STEPS.map(s => s.step.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const i of ids) expect(i).toMatch(/^[a-zA-Z0-9-]+$/);
  });
  test('toda la música se puede construir', () => {
    for (const { step } of ALL_STEPS) if (step.music) valid(step.music, step.id);
    for (const p of PATTERNS) { valid(p.music, p.id); p.variants?.forEach(v => valid(v.music, p.id + v.name)) }
    for (const s of STYLES) valid(s.music, s.id);
    for (const e of [...ALL_STEPS.flatMap(s => examples(s.step.body)), ...CHAPTERS.flatMap(c => examples(c.body))]) if (e.k === 'music' || e.k === 'jam') valid(e.cfg, e.l);
  });
  test('los ejemplos en menor dan los acordes correctos', () => {
    const e = ALL_STEPS.flatMap(s => examples(s.step.body)).find(x => x.l === 'Con Mi mayor');
    expect(e && e.k === 'prog' && e.steps.map(s => chordName(parseRoman(s[0], tonic(e.key, e.min))!)).join(' ')).toBe('Lam Rem Mi Lam');
  });
  test('chuletas: todo suena, tiene lección y el plan empieza por algo básico', () => {
    for (const s of SHEETS) {
      const base = { ...s.base, lh: 'red', rh: 'redonda' };
      for (const w of [...s.basics, ...s.more, ...s.extras]) { valid({ ...base, lh: w.lh || 'red', rh: w.rh || 'redonda', fills: w.fill ? [w.fill] : [], color: w.color }, s.id); expect(lessonOf(w), s.id + wayName(w)).toBeTruthy() }
      valid({ ...base, arr: s.plan, end: s.end }, s.id + ' plan');
      for (const p of s.plan) expect(lessonOf(p), s.id + p.lab).toBeTruthy();
      expect(s.plan.reduce((a, p) => a + p.n, 0)).toBeGreaterThan(2);
      // Lo básico no puede pedir una lección posterior a la de la propia progresión.
      expect(lessonOf(s.basics[0])!.level, s.id).toBeLessThanOrEqual(Math.max(s.level, 3));
    }
    expect(new Set(ALL_STEPS.map(x => sheetFor(x.step.music)?.id).filter(Boolean)).size).toBeGreaterThan(7);
  });
  test('los enlaces a teoría y los retos existen', () => {
    const ch = new Set(CHAPTERS.map(c => c.id));
    for (const { step } of ALL_STEPS) {
      if (step.theory) expect(ch.has(step.theory), step.id).toBe(true);
      if (step.quiz) expect(GAMES[step.quiz.game].levels[step.quiz.level], step.id).toBeTruthy();
    }
    for (const g of GLOSSARY) expect(ch.has(g.chapter), g.term).toBe(true);
  });
  test('ningún texto arrastra HTML ni marcas del prototipo', () => {
    for (const t of texts([ALL_STEPS.map(s => s.step), CHAPTERS, GLOSSARY, PATTERNS])) { expect(t).not.toMatch(/<\/?[a-z]+|data-ex|%[A-Z]+%|«Tú: /); expect((t.match(/\*\*/g) || []).length % 2, t).toBe(0) }
  });
  test('los pasos de la versión anterior siguen existiendo', () => {
    const ids = new Set(ALL_STEPS.map(s => s.step.id)), lost = Object.values(legacy).flat().filter(k => !ids.has(k));
    expect(lost).toEqual([]);
  });
});
