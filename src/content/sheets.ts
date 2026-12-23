/**
 * Chuletas: una por progresión. Cada una va de lo básico a los adornos y acaba con un plan para turnarlos.
 * Las notas no se escriben aquí: salen de los mismos patrones que suenan.
 */
import { FILLS } from '../music/progressions';
import { LEFT, RIGHT } from '../music/patterns';
import type { Fill, MusicConfig, Section } from '../music/sequence';
import type { Color } from '../music/theory';
import type { SavedJam } from '../state/store';
import { PATTERNS, stepById } from './index';

/** Dónde se aprende algo: un paso de la ruta o un patrón de la Biblioteca. */
export interface Lesson { level: number; route: string; title: string; step?: string }
export interface Way { lh?: string; rh?: string; fill?: Fill; color?: Color; tip: string }
export interface Sheet {
  id: string; title: string; mood: string; level: number; base: Omit<MusicConfig, 'lh' | 'rh'>; end: string;
  basics: Way[]; more: Way[]; extras: Way[]; plan: Section[];
}

const S = (id: string): Lesson => { const r = stepById(id)!; return { level: r.level.n, route: 'paso-' + id, title: r.step.title, step: id } };
const P = (id: string): Lesson => { const p = PATTERNS.find(x => x.id === id)!; return { level: p.level, route: 'patron-' + id, title: p.title } };
const LEFT_AT: Record<string, () => Lesson> = {
  red: () => S('curso2-0'), sosten: () => S('curso2-0'), uno: () => S('quietap'), quinta: () => S('quieta'), r5: () => S('curso1-1'), oct: () => S('estribillo'), balada: () => S('iz158'),
  alberti: () => S('ochoiz'), oompa: () => S('ochoiz'), tresillo: () => S('tresillo'), walk: () => S('iivi'), boogie: () => S('blues'), rock56: () => S('iz56'),
  respiraL: () => S('ancla'), espejoL: () => S('espejo'), triada: () => S('melizq'), bloqueL: () => S('mezcla1'), rotoL: () => S('mezcla2'), fueraL: () => S('vaiveniz'), tamborL: () => S('tambor'), amb: () => P('abierto'), oct8: () => P('cine')
};
const RIGHT_AT: Record<string, () => Lesson> = {
  redonda: () => S('curso2-0'), bloque: () => S('curso2-1'), drone: () => S('quieta'), drone8: () => S('quieta8'), corch: () => S('texcorch'), partido: () => S('texpartido'),
  fraseA: () => S('melA'), fraseB: () => S('melA'), fraseV: () => S('libremel'),
  fuera: () => S('texfuera'), subebaja: () => S('mezcla1'), ligapica: () => S('ligapica'), tamborR: () => S('tambor'),
  alterna: () => S('texalterna'), vaiven: () => S('vaivenpop'), balancin: () => S('balancin'), circulo: () => S('tresillos'), tresillos: () => S('tresillos'), rebote: () => S('rebote'),
  arpeg: () => S('texarpeg'), sinc: () => S('sincopa'), cont: () => S('contra'), b24: () => S('rockp'), impro: () => S('escalas'), tres: () => S('curso1-3'), q5: () => S('curso1-5'),
  ter: () => S('curso1-6'), imp5: () => S('curso1-7'), roll: () => S('formabaja'), sus2f: () => S('curso2-3'), sus2r: () => S('curso2-4'), turn: () => S('curso2-5'), hop: () => S('curso2-6'),
  respira: () => S('respira'), respirap: () => S('respirap'), ancla: () => S('ancla'), anclarp: () => S('ancla'), puente: () => S('puente'), espejo: () => S('espejo'),
  bump: () => S('curso2-7'), cascsus: () => S('curso2-8'), mix4: () => S('curso2-8'), rumba: () => S('rumba'), trem: () => P('trem'), bord: () => P('bord'), carr: () => P('carr'), cima: () => P('abierto')
};
const FILL_AT: Partial<Record<Fill, () => Lesson>> = { grace: () => S('agrace'), casc: () => S('acasc'), crom: () => S('acrom'), sus: () => P('sus43'), gosp: () => P('mezcla'), pass: () => P('mezcla') };

type Uses = { lh?: string; rh?: string; fill?: Fill; fl?: Fill[]; color?: Color; co?: Color };
/** Todas las lecciones que hacen falta para tocar algo. */
export function lessonsOf(w: Uses): Lesson[] {
  return [w.lh && LEFT_AT[w.lh]?.(), w.rh && RIGHT_AT[w.rh]?.(), ...[w.fill, ...(w.fl || [])].map(f => f && FILL_AT[f]?.()),
    (w.color || w.co) && (w.color || w.co) !== 'tri' ? S('unanota') : null].filter((x): x is Lesson => !!x);
}
/** La más avanzada de ellas; null si no hay ninguna. */
export function lessonOf(w: Uses): Lesson | null {
  const all = lessonsOf(w);
  return all.reduce<Lesson | null>((a, b) => (!a || b.level > a.level ? b : a), null);
}
/** Lo que aporta una fila: su novedad, dicha en corto. */
export function wayName(w: Way): string {
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  if (w.fill) return cap(FILLS[w.fill]);
  if (w.color) return w.color === 'sept' ? 'Acordes con séptima' : w.color === 'pop' ? 'Color pop: novenas y séptimas' : 'Color ambiente: novenas abiertas';
  const l = w.lh ? LEFT[w.lh].n : '', r = w.rh ? RIGHT[w.rh].n : '';
  return l && r ? `${l} + ${r.charAt(0).toLowerCase() + r.slice(1)}` : l || r;
}

const from = (id: string): Sheet['base'] => {
  const { lh, rh, arr, end, fills, every, color, drums, ...b } = stepById(id)!.step.music!;
  void [lh, rh, arr, end, fills, every, color, drums];
  return b;
};
const part = (lab: string, lh: string, rh: string, n: number, t: string, o: Partial<Section> = {}): Section => ({ lab, lh, rh, n, t, ...o });
const CASC: Way = { fill: 'casc', tip: 'En el último pulso, seis notas del acorde de abajo arriba. Una vez por vuelta es suficiente.' };
const CROM: Way = { fill: 'crom', tip: 'La izquierda toca la tecla de al lado justo antes del siguiente bajo. Suena a que sabes adónde vas.' };
const GRACE: Way = { fill: 'grace', tip: 'Roza la tecla de debajo de la tercera y resbala a ella. Rápido y flojito.' };
const SUS: Way = { fill: 'sus', tip: 'Cambia la tercera por la nota de encima y vuelve a la mitad del acorde. Crea tensión y la suelta.' };
const CARR: Way = { rh: 'carr', tip: 'Al final del acorde, la derecha corre por la escala hasta el siguiente.' };
const BORD: Way = { rh: 'bord', tip: 'La nota de arriba sube a su vecina y vuelve. El resto de la mano no se mueve.' };

export const SHEETS: Sheet[] = [
  {
    id: 'pop', title: 'Los cuatro acordes del pop', mood: 'La que más vas a usar: cientos de canciones', level: S('balada').level, base: { prog: 'pop4', key: 0, voic: 'smooth', bpm: 76 }, end: 'I',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'Un acorde por compás y a escuchar. Aprende aquí el camino más corto entre posiciones.' },
      { lh: 'red', rh: 'bloque', tip: 'La izquierda sostiene y la derecha marca los cuatro pulsos.' },
      { lh: 'balada', rh: 'redonda', tip: 'La izquierda abre el acorde: fundamental, quinta y octava. Pedal nuevo en cada acorde.' }],
    more: [{ lh: 'balada', rh: 'arpeg', tip: 'Las dos manos fluyen. Para estrofas tranquilas.' }, { lh: 'oct', rh: 'sinc', tip: 'Acordes adelantados sobre un bajo firme. Para el estribillo.' },
      { lh: 'tresillo', rh: 'redonda', tip: 'Bajo en 3 + 3 + 2: empuja sin correr.' }, { lh: 'amb', rh: 'cima', tip: 'Izquierda muy abierta y una melodía en la nota de arriba.' }],
    extras: [CASC, CROM, GRACE, { color: 'pop', tip: 'Añade la novena a los mayores y la séptima a los menores. Mismos dedos, otro aire.' }, CARR],
    plan: [part('Estrofa', 'red', 'redonda', 2, 'Larga y con sitio para cantar.'), part('Estrofa 2', 'balada', 'redonda', 2, 'Solo cambia la izquierda.'),
      part('Antes del estribillo', 'balada', 'arpeg', 1, 'Entra la derecha en movimiento y avisa con una cascada.', { fl: ['casc'] }),
      part('Estribillo', 'oct', 'sinc', 2, 'Lo más lleno. El bajo cromático une las vueltas.', { fl: ['crom'] }), part('Salida', 'balada', 'redonda', 1, 'Vuelves a lo de antes, con color.', { co: 'pop', fl: ['grace'] })]
  },
  {
    id: 'anos50', title: 'Años 50', mood: 'Dulce y nostálgica, la de las baladas de siempre', level: S('curso2-2').level, base: from('curso2-2'), end: 'I',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'Todos en estado fundamental: la misma forma de mano, que se desplaza.' }, { lh: 'red', rh: 'bloque', tip: 'Cuatro golpes iguales por acorde. Es la base de todo lo demás.' }],
    more: [{ lh: 'balada', rh: 'arpeg', tip: 'El sonido clásico de los 50: todo en arpegio.' }, { lh: 'oompa', rh: 'redonda', tip: 'Bajo y acorde, como un baile lento.' }, { lh: 'oct', rh: 'corch', tip: 'Corcheas seguidas para que se anime.' }],
    extras: [{ lh: 'red', rh: 'sus2f', tip: 'El segundo dedo entra y sale del acorde. El adorno más fácil y el que más luce.' }, { lh: 'red', rh: 'turn', tip: 'Un giro pequeño en el tiempo 4, para llegar al siguiente acorde.' },
      { lh: 'red', rh: 'hop', tip: 'La nota de arriba salta a su octava.' }, { lh: 'red', rh: 'bump', tip: 'Notas que rozan el acorde desde fuera y caen dentro.' }, { lh: 'red', rh: 'cascsus', tip: 'El adorno grande. Guárdalo para el final de la vuelta.' }],
    plan: [part('Base', 'red', 'bloque', 2, 'Sin adornos: que se entienda la canción.'), part('Primer adorno', 'red', 'sus2f', 1, 'El adorno fácil, en los cuatro acordes.'),
      part('Respira', 'red', 'bloque', 1, 'Vuelve la base. Un adorno destaca cuando antes no lo había.'), part('Giros', 'red', 'turn', 1, 'Ahora el movimiento está en el tiempo 4.'),
      part('Todo', 'red', 'cascsus', 1, 'La cascada, una vez, y a casa.')]
  },
  {
    id: 'epica', title: 'Pop épico', mood: 'Empieza en menor y se abre', level: S('quietap').level, base: from('quietap'), end: 'I',
    basics: [{ lh: 'uno', rh: 'drone', tip: 'La derecha no cambia nunca; el bajo hace que suene distinto.' }, { lh: 'uno', rh: 'drone8', tip: 'Lo mismo en corcheas: cuenta «1 y 2 y».' }, { lh: 'red', rh: 'redonda', tip: 'Con los acordes de verdad: La menor, Fa, Do y Sol.' }],
    more: [{ lh: 'balada', rh: 'redonda', tip: 'La izquierda se abre y todo crece.' }, { lh: 'oct8', rh: 'redonda', tip: 'Octavas que laten: banda sonora inmediata.' }, { lh: 'oct', rh: 'corch', tip: 'El estribillo con las dos manos a tope.' }],
    extras: [{ rh: 'trem', tip: 'Alterna rápido la nota de arriba con el resto. Para subir la tensión.' }, CASC, SUS, { color: 'amb', tip: 'Una novena en cada acorde y suena a cine.' }],
    plan: [part('Intro', 'uno', 'drone', 1, 'Casi nada. Deja que resuene.'), part('Crece', 'uno', 'drone8', 1, 'La derecha empieza a moverse.'), part('Se abre', 'balada', 'redonda', 2, 'Entran los acordes y la izquierda abierta.'),
      part('Arriba', 'oct8', 'redonda', 2, 'Octavas latiendo y una cascada al cerrar cada vuelta.', { fl: ['casc'] }), part('Calma', 'uno', 'drone', 1, 'Otra vez el principio: así se cierra una historia.')]
  },
  {
    id: 'ambiente', title: 'Ambiente en menor', mood: 'Lenta, en seis tiempos, para perderse', level: S('curso1-4').level, base: from('curso1-4'), end: 'i5',
    basics: [{ lh: 'r5', rh: 'none', tip: 'Fundamental en el 1 y quinta en el 2. El pedal hace el resto.' }, { lh: 'r5', rh: 'tres', tip: 'La derecha sigue subiendo en los tiempos 3, 4 y 5. En La baja una nota: ese es el toque especial.' }],
    more: [{ lh: 'r5', rh: 'q5', tip: 'Dos notas separadas por una quinta, repetidas como un latido.' }, { lh: 'r5', rh: 'ter', tip: 'De tercera en tercera: más dulce.' }],
    extras: [{ lh: 'r5', rh: 'imp5', tip: 'Cinco notas y libertad. Silencios largos: el pedal rellena.' }, CROM],
    plan: [part('Intro', 'r5', 'none', 1, 'Solo la izquierda.'), part('A', 'r5', 'tres', 2, 'La melodía de tres notas.'), part('B', 'r5', 'q5', 2, 'Quintas que laten: mismo bajo, otra luz.'),
      part('C', 'r5', 'ter', 1, 'Terceras, para bajar la intensidad.'), part('Improvisa', 'r5', 'imp5', 2, 'Tu turno. Vuelve a A cuando quieras.')]
  },
  {
    id: 'rock', title: 'Rock clásico', mood: 'Tres acordes y mucha energía', level: S('contra').level, base: { prog: 'rock', key: 7, bpm: 116 }, end: 'I',
    basics: [{ lh: 'red', rh: 'bloque', tip: 'Negras firmes. Sin pedal, o muy poco.' }, { lh: 'oct', rh: 'bloque', tip: 'El bajo en octavas le da cuerpo.' }],
    more: [{ lh: 'oct', rh: 'corch', tip: 'Corcheas seguidas: el motor del rock.' }, { lh: 'rock56', rh: 'b24', tip: 'Izquierda 5–6 y la derecha solo en el 2 y el 4.' }, { lh: 'oct', rh: 'cont', tip: 'La derecha en la «y»: se convierte en ska.' }],
    extras: [SUS, GRACE, CROM],
    plan: [part('Estrofa', 'oct', 'bloque', 2, 'Firme y seca.'), part('Sube', 'oct', 'corch', 2, 'La misma mano, el doble de golpes.'), part('Estribillo', 'rock56', 'b24', 2, 'Cambian las dos manos: es el momento fuerte.', { fl: ['grace'] }),
      part('Puente', 'oct', 'cont', 1, 'Aire a contratiempo.'), part('Final', 'oct', 'corch', 1, 'Todo, con el bajo cromático.', { fl: ['crom'] })]
  },
  {
    id: 'blues', title: 'Blues de doce compases', mood: 'Una vuelta larga que se aprende una vez', level: S('rockp').level, base: from('imprblues'), end: 'I7',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'Apréndete primero la forma: cuatro de I, dos de IV, dos de I, y V–IV–I–V.' }, { lh: 'boogie', rh: 'redonda', tip: 'La izquierda camina y la derecha solo sostiene.' }],
    more: [{ lh: 'rock56', rh: 'b24', tip: 'Versión rock and roll.' }, { lh: 'boogie', rh: 'cont', tip: 'Acordes a contratiempo sobre el boogie.' }, { lh: 'walk', rh: 'b24', tip: 'Bajo caminante, más jazz.' }],
    extras: [GRACE, { lh: 'boogie', rh: 'impro', tip: 'Escala de blues encima. Frases cortas y silencio entre ellas.' }, CROM],
    plan: [part('Tema', 'boogie', 'redonda', 1, 'Una vuelta entera, sin prisa.'), part('Con ritmo', 'rock56', 'b24', 1, 'Entra el rock and roll.'), part('Solo', 'boogie', 'impro', 1, 'Improvisas doce compases.'),
      part('Otra vez el tema', 'boogie', 'cont', 1, 'Vuelves con más chispa y notas de adorno.', { fl: ['grace'] })]
  },
  {
    id: 'lofi', title: 'Lo-fi: la forma que baja', mood: 'Séptimas suaves para dejar en bucle', level: S('lofip').level, base: { ...from('formabaja'), swing: .18 }, end: 'Imaj7',
    basics: [{ lh: 'uno', rh: 'redonda', tip: 'La misma forma de mano, bajando tecla a tecla.' }, { lh: 'uno', rh: 'roll', tip: 'Rueda el acorde de abajo arriba, no lo golpees.' }],
    more: [{ lh: 'uno', rh: 'partido', tip: 'Acorde partido en dos: más movimiento con los mismos dedos.' }, { lh: 'tresillo', rh: 'roll', tip: 'El bajo se despierta.' }],
    extras: [GRACE, BORD, CROM],
    plan: [part('A', 'uno', 'roll', 2, 'Acordes rodados y mucho aire.'), part('B', 'uno', 'partido', 2, 'Se mueve la derecha.'), part('C', 'tresillo', 'roll', 2, 'Ahora se mueve la izquierda. Nunca las dos a la vez.', { fl: ['grace'] }), part('A otra vez', 'uno', 'roll', 1, 'Y vuelta a empezar.')]
  },
  {
    id: 'jazz', title: 'ii–V–I', mood: 'La frase con la que habla el jazz', level: S('iivi').level, base: { prog: 'jazz', key: 0, bpm: 92, swing: .33 }, end: 'Imaj7',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'Tensión en Sol7, descanso en Do. Fíjate en lo poco que se mueve la derecha.' }, { lh: 'uno', rh: 'roll', tip: 'Rodado, para que no suene cuadrado.' }],
    more: [{ lh: 'walk', rh: 'redonda', tip: 'El bajo camina, un paso por pulso.' }, { lh: 'walk', rh: 'sinc', tip: 'Acordes adelantados sobre el bajo caminante.' }],
    extras: [GRACE, CROM, { lh: 'walk', rh: 'impro', tip: 'Improvisa con la escala mayor: vale para los tres acordes.' }],
    plan: [part('Tema', 'uno', 'roll', 2, 'Presenta los acordes.'), part('Camina', 'walk', 'redonda', 2, 'Entra el bajo.'), part('Con ritmo', 'walk', 'sinc', 2, 'La derecha responde al bajo.', { fl: ['grace'] }), part('Solo', 'walk', 'impro', 2, 'Tu improvisación.')]
  },
  {
    id: 'final', title: 'El final que emociona', mood: 'El iv menor prestado, para terminar canciones', level: S('final').level, base: from('final'), end: 'I',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'Entre Fa y Fa menor solo baja una tecla. Todo el efecto está ahí.' }, { lh: 'balada', rh: 'redonda', tip: 'Con la izquierda abierta suena a final de película.' }],
    more: [{ lh: 'balada', rh: 'arpeg', tip: 'En arpegio se oye mejor cómo baja la nota.' }, { lh: 'amb', rh: 'cima', tip: 'Melodía arriba, muy despacio.' }],
    extras: [SUS, CASC, { color: 'pop', tip: 'Novena en Do y en Fa; el Fa menor, con su séptima.' }],
    plan: [part('Presenta', 'red', 'redonda', 1, 'Limpia, para que se note el cambio.'), part('Abre', 'balada', 'arpeg', 2, 'Todo fluye.'), part('Despedida', 'balada', 'redonda', 1, 'Más lenta y con una cascada.', { fl: ['casc'] })]
  },
  {
    id: 'andaluza', title: 'Cadencia andaluza', mood: 'Baja cuatro escalones y suena a flamenco', level: S('andalu').level, base: { prog: 'andaluza', key: 9, bpm: 96 }, end: 'i',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'La menor, Sol, Fa y Mi. El último es mayor: lleva Sol♯.' }, { lh: 'oct', rh: 'bloque', tip: 'Con pulso y sin pedal.' }],
    more: [{ lh: 'oct', rh: 'rumba', tip: 'El ritmo de rumba en la derecha.' }, { lh: 'tresillo', rh: 'redonda', tip: 'El ritmo 3+3+2 le va de maravilla.' }, { lh: 'balada', rh: 'arpeg', tip: 'Versión lenta, como una guitarra.' }],
    extras: [GRACE, { rh: 'trem', tip: 'Trémolo en Mi, para sostener la tensión.' }, CARR],
    plan: [part('Intro', 'balada', 'arpeg', 1, 'Libre, como un toque de guitarra.'), part('Rumba', 'oct', 'rumba', 2, 'Entra el ritmo.'), part('Llama', 'tresillo', 'redonda', 1, 'Baja la derecha y manda el bajo.'), part('Rumba 2', 'oct', 'rumba', 2, 'Con notas de adorno.', { fl: ['grace'] })]
  },
  {
    id: 'canon', title: 'Canon', mood: 'Ocho acordes que siempre emocionan', level: S('plist').level, base: { prog: 'canon', key: 2, bpm: 72 }, end: 'I',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'Apréndete el bajo por parejas: Re–La, Si–Fa♯, Sol–Re, Sol–La.' }, { lh: 'red', rh: 'bloque', tip: 'Con pulso, para fijar los cambios.' }],
    more: [{ lh: 'balada', rh: 'redonda', tip: 'La izquierda fluye.' }, { lh: 'balada', rh: 'arpeg', tip: 'La versión de siempre.' }, { lh: 'alberti', rh: 'cima', tip: 'Bajo Alberti y melodía: suena clásico.' }],
    extras: [SUS, BORD, CARR, CASC],
    plan: [part('Acordes', 'red', 'redonda', 1, 'Los ocho acordes, desnudos.'), part('Izquierda', 'balada', 'redonda', 1, 'Se mueve la izquierda.'), part('Las dos manos', 'balada', 'arpeg', 1, 'Se mueven las dos.'), part('Canta', 'balada', 'bord', 1, 'La nota de arriba canta.'), part('Final', 'balada', 'arpeg', 1, 'Última vuelta, con cascada al final.', { fl: ['casc'] })]
  },
  {
    id: 'baja', title: 'Bajo que desciende', mood: 'El bajo baja por la escala y todo encaja', level: S('plist').level, base: { prog: 'baja', key: 0, bpm: 72 }, end: 'I',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'Do, Si, La, Sol, Fa, Mi, Re, Sol: es la izquierda la que cuenta la historia.' }],
    more: [{ lh: 'red', rh: 'partido', tip: 'La derecha se parte y el bajo sigue bajando.' }, { lh: 'balada', rh: 'redonda', tip: 'Izquierda abierta sobre cada bajo.' }, { lh: 'red', rh: 'arpeg', tip: 'Arpegio arriba, bajo largo.' }],
    extras: [SUS, BORD, { color: 'pop', tip: 'Con novenas gana amplitud.' }],
    plan: [part('A', 'red', 'redonda', 1, 'Que se oiga el bajo.'), part('B', 'red', 'partido', 1, 'La derecha se mueve.'), part('C', 'balada', 'redonda', 1, 'Ahora la izquierda.'), part('D', 'red', 'arpeg', 1, 'Arpegio y sus al cerrar.', { fl: ['sus'] })]
  }
];

/** Chuleta de una jam guardada: su propia base, y adornos que siempre le van bien. */
export function sheetOfJam(j: SavedJam): Sheet {
  const { lh, rh, fills, color, arr, end, ...base } = j.cfg, M = j.cfg.meter || 4, own: Way = { lh, rh, tip: 'Tal como la guardaste.' };
  void arr; void end;
  const min = !!j.cfg.min, simple = part('Base', 'red', 'redonda', 1, 'Solo los acordes.');
  return {
    id: 'jam-' + j.id, title: j.name, mood: 'Tu jam', level: 1, base: { ...base, color } as Sheet['base'], end: min ? 'i' : 'I',
    basics: [{ lh: 'red', rh: 'redonda', tip: 'Los acordes solos, para no olvidarlos.' }, own],
    more: M === 4 ? [{ lh: 'balada', rh: 'redonda', tip: 'Una izquierda que casi siempre funciona.' }, { lh: 'balada', rh: 'arpeg', tip: 'Todo en movimiento.' }] : [],
    extras: [...(fills || []).map((f): Way => ({ fill: f, tip: 'Ya lo llevas puesto en tu jam.' })), ...[CASC, CROM, GRACE].filter(w => !fills?.includes(w.fill!))],
    plan: [simple, part('La tuya', lh, rh, 2, 'Tu versión.'), part('Con adorno', lh, rh, 2, 'La misma, con una cascada al cerrar cada vuelta.', { fl: ['casc'] }), simple]
  };
}

const grades = (c: Pick<MusicConfig, 'prog' | 'custom'>) => (c.prog ? 'p:' + c.prog : c.custom || '');
const ALIAS: Record<string, string> = { 'p:pop4': 'pop', 'I V vi IV': 'pop', 'p:doowop': 'anos50', 'p:epica': 'epica' };
/** La chuleta de la progresión que usa un paso, si la hay. */
export function sheetFor(c?: MusicConfig): Sheet | undefined {
  if (!c) return undefined;
  const g = grades(c);
  return SHEETS.find(s => s.id === ALIAS[g]) || SHEETS.find(s => grades(s.base) === g);
}
