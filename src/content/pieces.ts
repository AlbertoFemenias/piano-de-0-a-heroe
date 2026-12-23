/**
 * Piezas: canciones por partes. Una parte se abre cuando sabes las técnicas que usa, estés en el nivel que estés.
 * Las técnicas no se escriben aquí: salen de los patrones de cada parte, igual que en las chuletas.
 */
import type { MusicConfig, Section } from '../music/sequence';
import type { AppState } from '../state/store';
import { LEVELS, stepById } from './index';
import { lessonsOf, SHEETS, type Lesson } from './sheets';

export interface Piece { id: string; title: string; mood: string; music: MusicConfig; parts: Section[]; /** Paso donde se aprenden sus acordes. */ chords: string; /** Paso de la ruta que la enseña entera. */ step?: string }

const sec = (lab: string, lh: string, rh: string, n: number, t: string, o: Partial<Section> = {}): Section => ({ lab, lh, rh, n, t, ...o });
const make = (p: Omit<Piece, 'parts'>, parts?: Section[]): Piece => {
  const own = parts || p.music.arr;
  return { ...p, parts: own || [sec('Entera', p.music.lh, p.music.rh, 1, 'De principio a fin.')], music: own ? { ...p.music, arr: own } : p.music };
};
/** Una pieza que es el final de un nivel. */
const route = (step: string, title: string, mood: string, chords: string) => make({ id: step, step, title, mood, chords, music: stepById(step)!.step.music! });
/** Una pieza montada con el plan de una chuleta. */
const sheet = (id: string, title: string, mood: string, chords: string) => {
  const s = SHEETS.find(x => x.id === id)!;
  return make({ id, title, mood, chords, music: { ...s.base, lh: s.plan[0].lh, rh: s.plan[0].rh, end: s.end } }, s.plan);
};

export const PIECES: Piece[] = [
  route('impro2', 'Improvisación en teclas negras', 'Tu primera pieza: imposible fallar', 'impro'),
  make({ id: 'banda', title: 'Banda sonora', mood: 'Empieza con tres notas y acaba a lo grande', chords: 'quieta', music: { custom: 'vi IV I V', key: 0, voic: 'root', lh: 'uno', rh: 'drone', bpm: 80, end: 'I' } }, [
    sec('Intro', 'uno', 'drone', 1, 'La mano quieta. Casi nada.'), sec('Crece', 'uno', 'drone8', 1, 'Lo mismo, en corcheas.'), sec('Acordes', 'red', 'redonda', 1, 'Entran los acordes de verdad.'),
    sec('Se abre', 'red', 'arpeg', 2, 'La derecha fluye.'), sec('Arriba', 'balada', 'corch', 2, 'Todo lleno: aquí es donde se te pone la piel de gallina.'), sec('Calma', 'uno', 'drone', 1, 'Vuelve el principio.')]),
  route('texp', 'Cuatro acordes: estrofa y estribillo', 'Dulce, de los años 50', 'curso2-0'),
  route('rell1p', 'Cuatro acordes con adornos', 'La misma historia, con más gracia', 'curso2-0'),
  route('curso1-8', 'Pieza ambiental en Re menor', 'Lenta y melancólica, con una parte tuya', 'curso1-0'),
  route('transpp', 'Los cuatro acordes en Sol', 'Lo que ya sabes, en otra tonalidad', 'transp'),
  make({ id: 'baladapop', title: 'La balada pop', mood: 'Do – Sol – Lam – Fa: la de media radio', chords: 'derecha', music: { prog: 'pop4', key: 0, voic: 'root', lh: 'red', rh: 'redonda', bpm: 76, end: 'I' } }, [
    sec('Intro', 'red', 'redonda', 1, 'Acordes largos.'), sec('Estrofa', 'red', 'partido', 2, 'Acorde partido, para cantar encima.'), sec('Estribillo', 'oct', 'bloque', 2, 'Octavas y negras.'),
    sec('Estrofa 2', 'balada', 'redonda', 2, 'Entra tu 1–5–8.'), sec('Puente', 'balada', 'arpeg', 1, 'Las dos manos en movimiento. Una vuelta y basta.'), sec('Último estribillo', 'oct', 'sinc', 2, 'Con síncopa: lo más vivo.')]),
  route('cancion1', 'Tu primera canción entera', 'Seis partes que crecen, avisan y descansan', 'curso2-0'),
  route('curso2-9', 'Cuatro acordes con todos los adornos', 'Para lucirse', 'curso2-0'),
  route('melp', 'Paseo', 'Tu primera melodía con acompañamiento', 'melA'),
  route('respirapz', 'Acordes que respiran', 'Lenta y emotiva, con solo tres acordes', 'curso2-0'),
  route('baladainv', 'La balada sin saltos', 'La misma balada, con la mano quieta', 'posiciones'),
  route('cifp', 'Canción de la ventana', 'Letra y acordes: la tocas leyendo', 'hoja'),
  route('mareap', 'Marea', 'Lam – Fa – Do – Sol girando en tresillos', 'posiciones'),
  sheet('rock', 'Rock clásico en Sol', 'Tres acordes y mucha energía', 'posiciones'),
  sheet('blues', 'Blues de doce compases', 'Con tu propio solo en medio', 'sept7'),
  sheet('canon', 'Canon', 'Ocho acordes que siempre emocionan', 'posiciones'),
  sheet('baja', 'El bajo que desciende', 'La izquierda cuenta la historia', 'posiciones'),
  route('adornp', 'Balada con adornos en las dos manos', 'Cascadas, roces y un bajo que camina', 'posiciones'),
  sheet('lofi', 'Lo-fi para dejar en bucle', 'Séptimas suaves y mucho aire', 'formabaja'),
  route('tresp', 'Engranajes', 'Las manos se van cambiando los papeles', 'mezcla1'),
  route('pasop1', 'La balada en movimiento', 'Los cuatro acordes del pop, con acordes de paso', 'posiciones'),
  route('pasop', 'La balada con aire de góspel', 'La misma balada, con más tensión en cada cambio', 'posiciones'),
  sheet('jazz', 'Jazz: la frase ii–V–I', 'El bajo camina y la derecha responde', 'iivi'),
  sheet('andaluza', 'Rumba andaluza', 'Baja cuatro escalones y suena a flamenco', 'andalu')
];
export const pieceById = (id: string) => PIECES.find(p => p.id === id);

type Known = Pick<AppState, 'done' | 'parts'>;
const chordLesson = (p: Piece): Lesson => { const r = stepById(p.chords)!; return { level: r.level.n, route: 'paso-' + p.chords, title: r.step.title, step: p.chords } };
const knowsStep = (s: Pick<Known, 'done'>, l: Lesson) => !!(l.step && s.done[l.step]) || LEVELS[l.level - 1].steps.every(x => s.done[x.id]);
/** Lo que falta por aprender para tocar una parte, de lo más fácil a lo más difícil. */
export function missing(s: Pick<Known, 'done'>, p: Piece, i: number): Lesson[] {
  if (p.step && s.done[p.step]) return [];
  const own = p.parts[i].need, all = [chordLesson(own ? { ...p, chords: own } : p), ...lessonsOf(p.parts[i])].filter(l => !knowsStep(s, l));
  return all.filter((l, k) => all.findIndex(x => x.route === l.route) === k).sort((a, b) => a.level - b.level);
}
export const partOpen = (s: Pick<Known, 'done'>, p: Piece, i: number) => !missing(s, p, i).length;
/** Las partes que ya salen: las marcadas a mano, o todas si el paso de la ruta está hecho. */
export const partDone = (s: Known, p: Piece, i: number) => !!(p.step && s.done[p.step]) || !!s.parts[p.id]?.includes(i);
export interface Progress { piece: Piece; open: number; done: number; total: number; next?: Lesson }
export function progressOf(s: Known, p: Piece): Progress {
  const ix = p.parts.map((_, i) => i), lack = ix.flatMap(i => missing(s, p, i)).sort((a, b) => a.level - b.level);
  return { piece: p, open: ix.filter(i => partOpen(s, p, i)).length, done: ix.filter(i => partDone(s, p, i)).length, total: ix.length, next: lack[0] };
}
/** Partes que se abren al aprender un paso. */
export function opened(before: Known, after: Known): { piece: Piece; part: Section }[] {
  return PIECES.flatMap(p => (p.parts.map((part, i) => ({ piece: p, part, i })).filter(x => !partOpen(before, p, x.i) && partOpen(after, p, x.i))));
}
/** Una parte abierta que aún no sale, para proponerla en la sesión de hoy. */
export function suggestion(s: Known): { piece: Piece; part: Section } | null {
  for (const p of PIECES) { const i = p.parts.findIndex((_, k) => partOpen(s, p, k) && !partDone(s, p, k)); if (i >= 0) return { piece: p, part: p.parts[i] } }
  return null;
}
