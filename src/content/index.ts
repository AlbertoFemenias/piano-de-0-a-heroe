/** Contenido de la app, con tipos. Los textos viven en los JSON de esta carpeta. */
import type { MusicConfig } from '../music/sequence';
import type { You } from '../audio/player';
import route from './route.json';
import theory from './theory.json';
import glossary from './glossary.json';
import patterns from './patterns.json';
import styles from './styles.json';

export type Example = { l: string } & (
  | { k: 'chord'; root: [number, number]; q: string; inv: number }
  | { k: 'prog'; key: number; min?: boolean; smooth?: boolean; steps: [string, number[]?][] }
  | { k: 'notes' | 'together'; notes: [number, string][] }
  | { k: 'music'; cfg: MusicConfig; metro?: boolean }
  | { k: 'jam'; cfg: MusicConfig; you?: You; scale?: boolean }
  | { k: 'family'; key: number }
  | { k: 'go'; to: string }
);
export type Block =
  | { p: string }
  | { h: string }
  | { ex: Example[] }
  | { li: { t: string; ex?: Example[] }[] }
  | { table: { head: string[]; rows: string[][] } }
  | { progs: true }
  | { hands: true }
  | { hoja: [string, string][] };
export type StepKind = 'play' | 'learn' | 'listen' | 'quiz' | 'piece' | 'jam';
export type GameId = 'construye' | 'nombra' | 'oido' | 'progresiones' | 'conduccion' | 'ritmo' | 'eco' | 'cifrado';
export type GameLevel = 'A' | 'B' | 'C';
export interface Step {
  id: string; kind: StepKind; title: string; body: Block[]; goal: string; theory?: string;
  music?: MusicConfig; you?: You; speed?: number; jam?: boolean;
  /** Por turnos: una vuelta la derecha, otra la izquierda y después las dos. */ relay?: boolean;
  /** Las partes salen en otro orden cada vez que se toca. */ mix?: boolean;
  quiz?: { game: GameId; level: GameLevel; n: number };
}
export interface Level { n: number; block: number; title: string; hook: string; outcome: string; piece: string; steps: Step[] }
export interface Chapter { id: string; title: string; summary: string; level: number; body: Block[] }
export interface Term { term: string; def: string; chapter: string }
export interface PatternCard {
  id: string; title: string; tag: string; difficulty: string; minutes: number; level: number; hook: string; music: MusicConfig;
  steps: string[]; why: string; ideas: string[]; source?: { title: string; author: string; url: string };
  variants?: { name: string; note: string; music: MusicConfig }[];
}
export interface Style { id: string; name: string; desc: string; music: MusicConfig }

export const BLOCKS = route.blocks;
/** En los textos, {n:paso} es el número del nivel donde está ese paso: así cambiar el orden no deja menciones viejas. */
const LEVEL_OF = new Map(route.levels.flatMap(l => l.steps.map(s => [s.id, l.n] as const)));
export const LEVELS = JSON.parse(JSON.stringify(route.levels).replace(/\{n:([\w-]+)\}/g, (_, id: string) => { if (!LEVEL_OF.has(id)) throw new Error('No existe el paso ' + id); return String(LEVEL_OF.get(id)) })) as Level[];
export const CHAPTERS = theory as unknown as Chapter[];
export const GLOSSARY = glossary as Term[];
export const PATTERNS = patterns as unknown as PatternCard[];
export const STYLES = styles as unknown as Style[];

export interface StepRef { level: Level; step: Step; index: number }
export const ALL_STEPS: StepRef[] = LEVELS.flatMap(level => level.steps.map((step, index) => ({ level, step, index })));
export const stepById = (id: string) => ALL_STEPS.find(s => s.step.id === id);
/** Los números romanos se ven desde el nivel que los explica. */
export const ROMANS_FROM = stepById('familia')!.level.n;
export const chapterById = (id: string) => CHAPTERS.find(c => c.id === id);
export const KIND_NAMES: Record<StepKind, string> = {
  play: 'Toca', learn: 'Entiende', listen: 'Escucha', quiz: 'Reto', piece: 'Pieza', jam: 'Crea'
};
/** La pieza con la que termina un nivel, para el repertorio. */
export const pieceOf = (l: Level) => l.steps[l.steps.length - 1];
