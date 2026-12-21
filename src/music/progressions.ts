/** Progresiones de referencia y escalas para improvisar. */
export interface Progression {
  id: string;
  n: string;
  r: string;
  k: number;
  min?: number;
  bpm: number;
  lh: string;
  rh: string;
  sc: string;
  ej?: string;
  d: string;
  dur?: number[];
}
export const PROGRESSIONS: Progression[] = [
  {
    id: 'pop4',
    n: 'Los 4 acordes del pop',
    r: 'I V vi IV',
    k: 0,
    bpm: 84,
    lh: 'oct',
    rh: 'bloque',
    sc: 'pmaj',
    ej: 'Let It Be, Someone Like You y cientos de éxitos',
    d: 'Optimista y redonda: la progresión más usada del pop.'
  },
  {
    id: 'epica',
    n: 'Pop épico',
    r: 'vi IV I V',
    k: 0,
    bpm: 80,
    lh: 'balada',
    rh: 'redonda',
    sc: 'pmaj',
    d: 'Los mismos acordes del pop empezando por el menor: melancólica y épica.'
  },
  {
    id: 'doowop',
    n: 'Años 50',
    r: 'I vi IV V',
    k: 0,
    bpm: 76,
    lh: 'balada',
    rh: 'arpeg',
    sc: 'pmaj',
    ej: 'Stand By Me y el doo-wop',
    d: 'Nostálgica, de balada clásica.'
  },
  {
    id: 'rock',
    n: 'Rock clásico',
    r: 'I IV V IV',
    k: 7,
    bpm: 120,
    lh: 'oct',
    rh: 'corch',
    sc: 'pmaj',
    ej: 'Wild Thing y el rock de garaje',
    d: 'Tres acordes y mucha energía.'
  },
  {
    id: 'canon',
    n: 'Canon de Pachelbel',
    r: 'I V vi iii IV I IV V',
    k: 2,
    bpm: 72,
    lh: 'balada',
    rh: 'arpeg',
    sc: 'pmaj',
    ej: 'el Canon en Re y muchas baladas',
    d: 'Ocho acordes que bajan como una escalera.'
  },
  {
    id: 'baja',
    n: 'Bajo descendente',
    r: 'I V/3 vi I/5 IV I/3 ii V',
    k: 0,
    bpm: 72,
    lh: 'red',
    rh: 'partido',
    sc: 'pmaj',
    ej: 'baladas de los 60 y 70',
    d: 'Gracias a las inversiones, el bajo baja nota a nota: Do, Si, La, Sol, Fa, Mi, Re.'
  },
  {
    id: 'andaluza',
    n: 'Cadencia andaluza',
    r: 'i bVII bVI V',
    k: 9,
    min: 1,
    bpm: 96,
    lh: 'oct',
    rh: 'sinc',
    sc: 'menor',
    ej: 'el flamenco y Hit the Road Jack',
    d: 'El sonido de España. Ojo: el último acorde es mayor.'
  },
  {
    id: 'jazz',
    n: 'ii–V–I de jazz',
    r: 'ii7 V7 Imaj7',
    dur: [4, 4, 8],
    k: 0,
    bpm: 92,
    lh: 'walk',
    rh: 'sinc',
    sc: 'pmaj',
    ej: 'Autumn Leaves y casi todo el jazz',
    d: 'La cadencia más importante del jazz.'
  },
  {
    id: 'blues',
    n: 'Blues de 12 compases',
    r: 'I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7',
    k: 0,
    bpm: 104,
    lh: 'boogie',
    rh: 'cont',
    sc: 'blues',
    ej: 'Johnny B. Goode y todo el rock and roll',
    d: 'Doce compases y tres acordes: la base del rock.'
  },
  {
    id: 'royal',
    n: 'Royal Road (J-pop, lo-fi)',
    r: 'IVmaj7 V7 iii7 vi7',
    k: 0,
    bpm: 78,
    lh: 'balada',
    rh: 'redonda',
    sc: 'pmaj',
    ej: 'el anime, el J-pop y el lo-fi',
    d: 'Dulce y nostálgica, con séptimas.'
  },
  {
    id: 'mixo',
    n: 'Rock con ♭VII',
    r: 'I bVII IV I',
    k: 2,
    bpm: 100,
    lh: 'tresillo',
    rh: 'corch',
    sc: 'pmaj',
    ej: 'Sweet Home Alabama y el final de Hey Jude',
    d: 'Un acorde prestado que suena a rock de estadio.'
  },
  {
    id: 'creep',
    n: 'El iv menor',
    r: 'I III IV iv',
    k: 0,
    bpm: 84,
    lh: 'balada',
    rh: 'arpeg',
    sc: 'pmaj',
    ej: 'Creep (Radiohead)',
    d: 'El IV que se vuelve menor: emoción pura.'
  }
];
export const SCALES: Record<string, { n: string; iv: number[] }> = {
  pmaj: { n: 'pentatónica mayor', iv: [0, 2, 4, 7, 9] },
  blues: { n: 'escala de blues', iv: [0, 3, 5, 6, 7, 10] },
  menor: { n: 'escala menor natural', iv: [0, 2, 3, 5, 7, 8, 10] }
};
export const COLORS: Record<string, string> = {
  tri: 'tríadas',
  sept: 'séptimas',
  pop: 'pop moderno (add9 y m7)',
  amb: 'ambiente (add9 abiertos)'
};
export const FILLS: Record<string, string> = {
  crom: 'cromático en el bajo',
  casc: 'cascada',
  sus: 'sus4 que resuelve en 3',
  grace: 'nota de adorno',
  gosp: 'vecino góspel',
  pass: 'acorde de paso'
};
