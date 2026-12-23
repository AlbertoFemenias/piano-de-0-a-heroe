/** La sesión de hoy: qué tocar, en qué orden y por qué. Función pura del estado. */
import { ALL_STEPS, LEVELS, pieceOf, stepById, type GameId, type GameLevel, type Level, type StepRef } from '../content';
import { suggestion } from '../content/pieces';
import type { AppState } from './store';

export interface SessionItem {
  id: string; role: 'warmup' | 'new' | 'review' | 'train' | 'free'; title: string; reason: string; route: string;
}

export const nextStep = (s: AppState): StepRef | null => {
  // Si alguien ha empezado un nivel más adelante, se sigue desde ahí antes de rellenar huecos.
  const last = s.last ? ALL_STEPS.findIndex(x => x.step.id === s.last) : -1;
  return ALL_STEPS.slice(last + 1).find(x => !s.done[x.step.id]) || ALL_STEPS.find(x => !s.done[x.step.id]) || null;
};
export const levelDone = (s: AppState, n: number) => LEVELS[n - 1].steps.every(x => s.done[x.id]);
/** Nivel alcanzado: el del siguiente paso, o el último si ya está todo. */
export const currentLevel = (s: AppState) => nextStep(s)?.level.n ?? LEVELS.length;
export const repertoire = (s: AppState) => LEVELS.filter(l => s.done[pieceOf(l).id]);

/** El juego que toca según el nivel, rotando de un día a otro. */
export function gameFor(level: number, day: string): { game: GameId; level: GameLevel } {
  // Cada juego entra después del paso que lo presenta, esté en el nivel que esté.
  const past = (id: string) => level > stepById(id)!.level.n, at = (id: string) => level >= stepById(id)!.level.n;
  const menu: { game: GameId; level: GameLevel }[] = [{ game: 'ritmo', level: at('retoritmo') ? 'B' : 'A' }];
  if (at('retoear')) menu.push({ game: 'oido', level: past('retoearc') ? 'C' : 'A' }, { game: 'construye', level: past('retoearc') ? 'C' : past('retoinv') ? 'B' : 'A' });
  if (past('retowhat')) menu.push({ game: 'nombra', level: past('retoinv') ? 'B' : 'A' });
  if (past('retovoice')) menu.push({ game: 'conduccion', level: 'A' });
  if (past('retoeco')) menu.push({ game: 'eco', level: past('oda') && level > stepById('escalas')!.level.n ? 'C' : past('posiciones') ? 'B' : 'A' });
  if (past('retocif')) menu.push({ game: 'cifrado', level: past('sept7') ? 'B' : 'A' });
  if (past('retoprog4')) menu.push({ game: 'progresiones', level: past('retoprog') ? 'B' : 'A' });
  const n = Number(day.replace(/-/g, '')) % 9973;
  return menu[n % menu.length];
}

export const GAME_TITLES: Record<GameId, string> = {
  construye: 'Construye', nombra: '¿Qué acorde es?', oido: 'Oído', progresiones: 'Progresiones', conduccion: 'Conducción', ritmo: 'Ritmo', eco: 'Eco', cifrado: 'Cifrado'
};

function warmReason(s: AppState, l: Level) {
  const t = s.tempos[pieceOf(l).id], full = pieceOf(l).music?.bpm;
  if (!t || !full) return 'Para calentar, una pieza que ya sabes';
  return t.last >= full ? `La última vez, a su tempo: ${t.last} ppm` : `La última vez, a ${t.last} ppm de ${full}`;
}

export function sessionFor(s: AppState, day: string): SessionItem[] {
  const out: SessionItem[] = [], level = currentLevel(s), doneToday = s.session.date === day ? s.session.ids : [];
  const pieces = repertoire(s).filter(l => l.n < level || levelDone(s, l.n));
  if (pieces.length) {
    // La pieza que lleva más tiempo sin tocarse. Lo tocado hoy no la cambia por otra a media sesión.
    const kept = pieces.find(l => doneToday.includes('warm-' + pieceOf(l).id));
    const l = kept || [...pieces].sort((a, b) => (s.pieces[pieceOf(a).id] || '').localeCompare(s.pieces[pieceOf(b).id] || '') || a.n - b.n)[0];
    out.push({ id: 'warm-' + pieceOf(l).id, role: 'warmup', title: l.piece, reason: warmReason(s, l), route: 'pieza-' + pieceOf(l).id });
  }
  const fresh = ALL_STEPS.filter(x => doneToday.includes(x.step.id)).map(x => x);
  const want = 2, next: StepRef[] = [...fresh];
  // Lo que ya está en la sesión de hoy no se propone dos veces, aunque siga sin hacerse.
  let probe: AppState = { ...s, done: { ...s.done, ...Object.fromEntries(fresh.map(x => [x.step.id, day])) } };
  while (next.length < want) {
    const n = nextStep(probe);
    if (!n) break;
    next.push(n);
    probe = { ...probe, done: { ...probe.done, [n.step.id]: day }, last: n.step.id };
  }
  for (const n of next.slice(0, Math.max(want, fresh.length))) out.push({
    id: n.step.id, role: 'new', title: n.step.title, reason: `Nivel ${n.level.n}, paso ${n.index + 1} de ${n.level.steps.length}`, route: 'paso-' + n.step.id
  });
  // Lo que se quedó en «todavía no» o en «casi» vuelve otro día, empezando por lo más antiguo.
  const weak = ALL_STEPS.filter(x => { const f = s.feel[x.step.id]; return doneToday.includes('repaso-' + x.step.id) || (f && f.g < 3 && f.at < day) })
    .filter(x => !out.some(o => o.id === x.step.id || o.route === 'pieza-' + x.step.id));
  const again = weak.find(x => doneToday.includes('repaso-' + x.step.id)) || [...weak].sort((a, b) => s.feel[a.step.id].at.localeCompare(s.feel[b.step.id].at))[0];
  if (again) out.push({ id: 'repaso-' + again.step.id, role: 'review', title: again.step.title, reason: s.feel[again.step.id]?.g === 1 ? 'Se te resistió: prueba más despacio' : s.feel[again.step.id]?.g === 2 ? 'Casi te salía: una vuelta más' : 'Repasado', route: 'paso-' + again.step.id });
  if (level >= 2) {
    const g = gameFor(level, day);
    out.push({ id: 'train-' + g.game, role: 'train', title: GAME_TITLES[g.game], reason: 'Una ronda corta con lo que más te cuesta', route: `juego-${g.game}-${g.level}` });
  }
  // Tocar por gusto: un día una parte nueva de una pieza, otro día la jam.
  const part = suggestion(s);
  if (part && level >= 3 && Number(day.slice(-2)) % 2 === 0) out.push({ id: 'free', role: 'free', title: part.piece.title, reason: part.piece.parts.length > 1 ? `Aprende una parte de esta pieza: ${part.part.lab}` : 'Ya puedes tocar esta pieza', route: 'pieza-' + part.piece.id });
  else if (level >= 4) out.push({ id: 'free', role: 'free', title: 'Toca por gusto', reason: 'Improvisa encima de la jam: aquí no hay notas malas', route: 'jam' });
  return out;
}
