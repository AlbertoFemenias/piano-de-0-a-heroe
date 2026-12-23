import { describe, expect, test } from 'vitest';
import { ALL_STEPS, CHAPTERS, GLOSSARY, LEVELS, PATTERNS, pieceOf, STYLES, type Block, type Example } from '../src/content';
import { lessonOf, sheetFor, SHEETS, wayName } from '../src/content/sheets';
import { LEFT, RIGHT } from '../src/music/patterns';
import { buildSequence, notesOf, type MusicConfig } from '../src/music/sequence';
import { chordName, parseRoman, tonic } from '../src/music/theory';
import { GAMES } from '../src/state/games';
import { gameFor } from '../src/state/session';
import legacy from '../src/state/legacy-steps.json';

const examples = (b: Block[]): Example[] => b.flatMap(x => ('ex' in x ? x.ex : 'li' in x ? x.li.flatMap(l => l.ex || []) : []));
function valid(cfg: MusicConfig, where: string) {
  for (const s of [{ lh: cfg.lh, rh: cfg.rh }, ...(cfg.arr || [])]) { expect(LEFT[s.lh], `${where} izq ${s.lh}`).toBeTruthy(); expect(RIGHT[s.rh], `${where} der ${s.rh}`).toBeTruthy() }
  if (cfg.custom) for (const t of cfg.custom.split(' ')) expect(parseRoman(t, tonic(0)), `${where} ${t}`).toBeTruthy();
  notesOf(buildSequence(cfg), cfg);
}
const texts = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : []);

describe('contenido', () => {
  test('27 niveles; cada uno acaba en su pieza', () => {
    expect(LEVELS.map(l => l.n)).toEqual(Array.from({ length: 27 }, (_, i) => i + 1));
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
  test('la ruta no cansa: como mucho dos pasos seguidos sin tocar, y ningún título repetido', () => {
    for (const l of LEVELS) { let run = 0; for (const x of l.steps) { run = x.kind === 'learn' || x.kind === 'listen' ? run + 1 : 0; expect(run, `nivel ${l.n}, ${x.id}`).toBeLessThanOrEqual(2) } }
    const titles = ALL_STEPS.map(x => x.step.title); expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
  });
  test('la sesión diaria no pide un juego antes de que la ruta lo presente', () => {
    const first = (g: string, lv?: string) => ALL_STEPS.find(x => x.step.quiz?.game === g && (!lv || x.step.quiz.level === lv))?.level.n;
    for (let l = 1; l <= 27; l++) for (let d = 1; d < 29; d++) {
      const g = gameFor(l, `2026-01-${String(d).padStart(2, '0')}`);
      expect(first(g.game), `${g.game} en el nivel ${l}`).toBeLessThanOrEqual(Math.max(l, 2));
      expect(first(g.game, g.level) ?? 0, `${g.game} ${g.level} en el nivel ${l}`).toBeLessThanOrEqual(Math.max(l, 2));
    }
  });
  test('las dos manos nunca comparten tecla en la ruta', () => {
    for (const { step } of ALL_STEPS) if (step.music) for (const seed of [1, 2, 3]) {
      const n = notesOf(buildSequence(step.music), step.music, seed), r = n.filter(x => x.h === 'R');
      for (const a of n) if (a.h === 'L') expect(r.some(b => b.m === a.m && b.t < a.t + a.d - .01 && a.t < b.t + b.d - .01), `${step.id}, tiempo ${a.t}, ${a.label}`).toBe(false);
    }
  });
  test('se improvisa en cada nivel del 1 al 22', () => {
    const own = /impro|imp3|imp5|una|responde|acomp|adorna|respiralib|posturas|vecinolib|fraseV/;
    for (const l of LEVELS.slice(0, 22)) expect(l.steps.some(s => s.music && (own.test(s.music.rh) || ['impro2', 'libremix'].includes(s.id))), l.title).toBe(true);
  });
  test('las piezas se tocan con las dos manos, con un paso antes para juntarlas', () => {
    for (const l of LEVELS.slice(0, -1)) {
      const end = pieceOf(l), hands = l.steps.filter(s => s !== end && s.you === 'both');
      if (end.id !== 'imprblues') expect(end.you, l.title).toBe('both');
      for (const s of hands) if (s.relay) expect(buildSequence(s.music!).ends, s.id).toBe(false);
      if (l.n > 3) expect(hands.length + (end.relay ? 1 : 0) + (l.n < 10 ? 1 : 0), l.title).toBeGreaterThan(0);
    }
  });
  test('la teoría va en el orden de la ruta', () => { const n = CHAPTERS.map(c => c.level); expect(n).toEqual([...n].sort((x, y) => x - y)) });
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
