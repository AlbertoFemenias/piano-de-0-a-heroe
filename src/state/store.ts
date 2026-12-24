/** Estado de la persona: progreso, práctica, ajustes y jams guardadas. Vive en este navegador. */
import { computed, signal } from '@preact/signals';
import type { Instrument } from '../audio/engine';
import type { MusicConfig } from '../music/sequence';
import { ALL_STEPS } from '../content';
import legacySteps from './legacy-steps.json';

export interface Item { box: number; due: string; ok: number; seen: number }
export interface Score { streak: number; best: number; ok: number; total: number }
/** Tempo al que se ha dado por bueno un paso, en pulsos por minuto. */
export interface Tempo { last: number; best: number }
/** 1 todavía no, 2 casi, 3 me sale. */
export interface Feel { g: 1 | 2 | 3; at: string }
export interface SavedJam { id: string; name: string; cfg: MusicConfig; at: string }
export interface Settings {
  instrument: Instrument; volume: number; reverb: number; theme: 'auto' | 'light' | 'dark';
  names: 'all' | 'do' | 'none'; computerKeys: boolean; guide: boolean; countIn: boolean; fingers: boolean;
}
export interface AppState {
  v: 2; started: boolean;
  done: Record<string, string>; bestRun: Record<string, number>;
  days: Record<string, number>; items: Record<string, Item>; scores: Record<string, Score>;
  session: { date: string; ids: string[] }; last: string | null; pieces: Record<string, string>;
  tempos: Record<string, Tempo>;
  /** Versión del orden de la ruta: si cambia, se busca el siguiente paso desde el principio. */
  route: number;
  /** Partes de cada pieza marcadas como «Me sale». */
  parts: Record<string, number[]>;
  /** Cómo dijo la persona que le salía cada paso, y cuándo. */
  feel: Record<string, Feel>;
  jams: SavedJam[]; draft: MusicConfig | null; read: string[]; settings: Settings;
}

const ROUTE = 5;
const KEY = 'piano-heroe.v2', OLD_KEY = 'piano0h';
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (iso: string, n: number) => { const [y, m, d] = iso.split('-').map(Number); return today(new Date(y, m - 1, d + n, 12)) };

export const blank = (): AppState => ({
  v: 2, started: false, done: {}, bestRun: {}, days: {}, items: {}, scores: {}, session: { date: '', ids: [] }, last: null, pieces: {}, tempos: {}, route: ROUTE, parts: {}, feel: {},
  jams: [], draft: null, read: [],
  settings: { instrument: 'grand', volume: .85, reverb: .25, theme: 'auto', names: 'do', computerKeys: true, guide: false, countIn: true, fingers: true }
});

/** Completa lo que falte en un estado guardado por una versión anterior. */
export function normalize(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object' || (raw as AppState).v !== 2) return null;
  const b = blank(), s = raw as Partial<AppState>, out = { ...b, ...s, settings: { ...b.settings, ...(s.settings || {}) } };
  for (const k of ['done', 'bestRun', 'days', 'items', 'scores', 'pieces', 'tempos', 'parts', 'feel'] as const) if (!out[k] || typeof out[k] !== 'object') (out as Record<string, unknown>)[k] = {};
  for (const k of ['jams', 'read'] as const) if (!Array.isArray(out[k])) (out as Record<string, unknown>)[k] = [];
  if (s.route !== ROUTE) { out.last = null; out.route = ROUTE }
  if (!out.session || !Array.isArray(out.session.ids)) out.session = b.session;
  return out;
}

/** Trae el progreso de la primera versión de la app, que guardaba con otra forma. */
export function fromLegacy(raw: unknown): AppState | null {
  const o = raw as { tr?: { ck?: Record<string, number>; cd?: Record<string, Record<string, number>> }; done?: Record<string, unknown>; days?: string[]; vol?: number; intro?: unknown } | null;
  if (!o || typeof o !== 'object' || !o.tr) return null;
  const s = blank(), when = today(), known = new Set(ALL_STEPS.map(x => x.step.id));
  const mark = (id: string) => { if (known.has(id)) s.done[id] = when };
  Object.keys(o.tr.ck || {}).forEach(k => o.tr!.ck![k] && mark(k));
  for (const [id, steps] of Object.entries(o.tr.cd || {})) for (const i of Object.keys(steps || {})) if (steps[i]) {
    if (id.startsWith('curso')) mark(`${id}-${i}`);
    const old = (legacySteps as Record<string, string[]>)[id];
    if (old?.[+i]) mark(old[+i]);
  }
  for (const d of Array.isArray(o.days) ? o.days : []) if (/^\d{4}-\d\d-\d\d$/.test(d)) s.days[d] = 300;
  s.started = Object.keys(s.done).length > 0;
  return s.started ? s : null;
}

function read(): AppState {
  try {
    const cur = localStorage.getItem(KEY);
    if (cur) { const s = normalize(JSON.parse(cur)); if (s) return s }
    const old = localStorage.getItem(OLD_KEY);
    if (old) { const s = fromLegacy(JSON.parse(old)); if (s) return s }
  } catch { /* almacenamiento bloqueado o dañado: se empieza de cero */ }
  return blank();
}

export const state = signal<AppState>(read());
export const storageWorks = signal(true);
let pending = 0;
function flush() {
  pending = 0;
  try { localStorage.setItem(KEY, JSON.stringify(state.value)); storageWorks.value = true } catch { storageWorks.value = false }
}
export function update(change: (s: AppState) => Partial<AppState>) {
  state.value = { ...state.value, ...change(state.value) };
  if (!pending) pending = window.setTimeout(flush, 150);
}
export const flushNow = () => { if (pending) { clearTimeout(pending); flush() } };
window.addEventListener('pagehide', flushNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushNow() });
/** El día en curso. Se mira al volver a la app y cada minuto: si se queda abierta de noche, Hoy pasa al día nuevo. */
export const dayNow = signal(today());
const tick = () => { dayNow.value = today() };
document.addEventListener('visibilitychange', tick);
window.addEventListener('focus', tick);
window.setInterval(tick, 60000);
// Otra pestaña ha guardado: se adopta su versión para no pisarla.
window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) try { const s = normalize(JSON.parse(e.newValue)); if (s) state.value = s } catch { /* se ignora */ } });

export const settings = computed(() => state.value.settings);
export const setSettings = (p: Partial<Settings>) => update(s => ({ settings: { ...s.settings, ...p } }));
export const isDone = (id: string) => !!state.value.done[id];

export function saveTempo(id: string, bpm: number) {
  update(s => ({ tempos: { ...s.tempos, [id]: { last: bpm, best: Math.max(bpm, s.tempos[id]?.best || 0) } } }));
}
/** Pide al navegador que no borre lo guardado si le falta espacio. Firefox preguntaría a la persona: ahí no se pide. */
let asked = false;
function persist() { if (asked || /Firefox/.test(navigator.userAgent)) return; asked = true; try { void navigator.storage?.persist?.().catch(() => { /* no pasa nada */ }) } catch { /* sin soporte */ } }
export function completeStep(id: string) {
  persist();
  // Repasar un paso ya hecho no cambia por dónde vas en la ruta.
  update(s => (s.done[id] ? {} : { started: true, done: { ...s.done, [id]: today() }, last: id }));
  markSession(id);
  addPractice(0);
}
export function undoStep(id: string) { update(s => { const done = { ...s.done }, feel = { ...s.feel }; delete done[id]; delete feel[id]; return { done, feel } }) }
export const rateStep = (id: string, g: Feel['g']) => update(s => ({ started: true, feel: { ...s.feel, [id]: { g, at: today() } } }));

export function markSession(id: string) {
  update(s => { const d = today(), cur = s.session.date === d ? s.session.ids : []; return { session: { date: d, ids: cur.includes(id) ? cur : [...cur, id] } } });
}
/** Suma segundos de práctica al día de hoy. Con 0, solo marca el día como practicado. */
export function addPractice(seconds: number) {
  update(s => { const d = today(); return { days: { ...s.days, [d]: Math.round((s.days[d] || 0) + seconds) } } });
}
export const touchPiece = (id: string) => update(s => ({ started: true, pieces: { ...s.pieces, [id]: today() } }));

export const togglePart = (id: string, i: number) => update(s => { const l = s.parts[id] || []; return { parts: { ...s.parts, [id]: l.includes(i) ? l.filter(x => x !== i) : [...l, i] } } });

/** Días seguidos con práctica hasta hoy (o hasta ayer, si hoy aún no se ha tocado). */
export function streakOf(days: Record<string, number>, now = today()): number {
  let d = days[now] != null ? now : addDays(now, -1), n = 0;
  while (days[d] != null) { n++; d = addDays(d, -1) }
  return n;
}

/* ---------- copia de seguridad ---------- */
const PREFIX = 'PIANO2.';
export function exportCode(s = state.value): string {
  let bin = '';
  new TextEncoder().encode(JSON.stringify(s)).forEach(b => { bin += String.fromCharCode(b) });
  return PREFIX + btoa(bin);
}
export function importCode(code: string): AppState | null {
  const c = code.replace(/\s+/g, '');
  const decode = (t: string) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), x => x.charCodeAt(0))));
  try {
    if (c.startsWith(PREFIX)) return normalize(decode(c.slice(PREFIX.length)));
    if (c.startsWith('P0H1.')) return fromLegacy(decode(c.slice(5)));
  } catch { /* código incompleto */ }
  return null;
}
export function replaceState(s: AppState) { state.value = s; flush() }
export const resetProgress = () => update(s => ({ ...blank(), started: true, settings: s.settings, jams: s.jams, draft: s.draft }));
