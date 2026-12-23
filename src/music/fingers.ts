/**
 * Digitación: qué dedo toca cada nota (1 pulgar … 5 meñique).
 * Si lo que toca una mano en un acorde cabe en una posición quieta, cada tecla tiene su dedo fijo, como en los libros.
 * Si no cabe, se busca el camino con menos estiramientos y saltos.
 */
type Hand = 'L' | 'R';
interface Item { t: number; m: number; h: Hand; ci: number; f?: number; /** dedo que pide el texto */ fx?: number; /** melodía de una nota: la mano no se recoloca en cada acorde */ line?: boolean }

/** Dedos para un grupo de teclas de grave a agudo, sin mover la mano. Devuelve null si no cabe. */
export function handShape(ms: number[], h: Hand): number[] | null {
  const n = ms.length, span = ms[n - 1] - ms[0];
  if (n > 5 || span > 15) return null;
  // Se calcula para la derecha; la izquierda es su espejo.
  const gaps = ms.slice(1).map((m, i) => m - ms[i]), g = h === 'R' ? gaps : [...gaps].reverse();
  let f: number[];
  if (n === 1) f = [h === 'R' ? 3 : 5];
  else if (n === 2) f = [1, g[0] <= 2 ? 2 : g[0] <= 4 ? 3 : g[0] === 5 ? 4 : 5];
  else if (n === 3) f = g[0] <= 3 && g[1] <= 3 && span <= 5 ? [1, 2, 3] : g[1] <= 2 ? [1, 4, 5] : h === 'R' ? (g[1] >= 5 && g[0] < 5 ? [1, 2, 5] : [1, 3, 5]) : (g[1] >= 5 ? [1, g[0] <= 2 ? 2 : 3, 5] : [1, 3, 5]);
  else if (n === 4) {
    const near = [3.5, 2, 2, 2], cost = (c: number[]) => g.reduce((s, x, i) => { let w = 0; for (let k = c[i]; k < c[i + 1]; k++) w += near[k - 1]; return s + Math.abs(x - w) }, 0);
    // Acorde de séptima en su sitio, tecla sí y tecla no: 1-2-3-5, como en el nivel del jazz.
    f = g.every(x => x === 3 || x === 4) ? [1, 2, 3, 5] : [[1, 2, 3, 5], [1, 2, 4, 5], [1, 3, 4, 5], [1, 2, 3, 4]].reduce((a, b) => (cost(b) < cost(a) - .01 ? b : a));
  } else f = [1, 2, 3, 4, 5];
  if (n === 1) return f;
  if (h === 'R') return f;
  // En la izquierda el meñique va abajo. Quinta y octava: 5-2-1; tríadas: 5-3-1, o 5-2-1 si abajo hay una cuarta o más.
  const l = [...f].reverse();
  if (n === 3 && f[1] !== 4 && f[2] === 5) l[1] = gaps[0] >= 5 ? 2 : 3;
  if (n === 3 && gaps[0] <= 2 && f[2] === 5) l[1] = 4;
  return l;
}

/** Separación cómoda y máxima, en semitonos, entre dos dedos de la derecha (de menor a mayor). */
const REACH: Record<string, [number, number, number, number]> = {
  '12': [-3, 1, 5, 9], '13': [-3, 3, 7, 11], '14': [-2, 5, 9, 12], '15': [0, 7, 12, 15],
  '23': [1, 1, 2, 5], '24': [2, 3, 4, 7], '25': [3, 4, 8, 10], '34': [1, 1, 2, 4], '35': [2, 3, 4, 7], '45': [1, 1, 2, 5]
};
function step(d: number, a: number, b: number): number {
  if (!d) return a === b ? 0 : 3;
  if (a === b) return 5 + Math.abs(d) * .15;
  if (a > b) { d = -d;[a, b] = [b, a] }
  const [lo, clo, chi, hi] = REACH[`${a}${b}`];
  if (d < lo || d > hi) return 6 + Math.abs(d) * .2;
  // El pulgar puede pasar por debajo; los demás dedos no se cruzan.
  return d < clo ? (a === 1 && d < 0 ? 1.2 : 1 + (clo - d) * .4) : d > chi ? (d - chi) * .8 : 0;
}
const black = (m: number) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

function path(groups: number[][], h: Hand): number[][] {
  const opts = groups.map(g => (g.length > 1 ? [handShape(g, h) || g.map((_, i) => Math.min(5, i + 1))] : [[1], [2], [3], [4], [5]]));
  let best = opts[0].map(f => ({ c: g0(groups[0], f), p: [f] }));
  function g0(ms: number[], f: number[]) { return f.length === 1 ? (black(ms[0]) && (f[0] === 1 || f[0] === 5) ? 1.5 : 0) + (f[0] === 4 ? .3 : 0) : 0 }
  for (let i = 1; i < groups.length; i++) best = opts[i].map(f => {
    let r = { c: Infinity, p: [] as number[][] };
    for (const b of best) {
      const pf = b.p[b.p.length - 1], sign = h === 'R' ? 1 : -1;
      const c = b.c + step((groups[i][0] - groups[i - 1][0]) * sign, pf[0], f[0]) + (f.length > 1 && pf.length > 1 ? step((groups[i][f.length - 1] - groups[i - 1][pf.length - 1]) * sign, pf[pf.length - 1], f[f.length - 1]) : 0) + g0(groups[i], f);
      if (c < r.c) r = { c, p: [...b.p, f] };
    }
    return r;
  });
  return best.reduce((a, b) => (b.c < a.c ? b : a)).p;
}

/** Melodías: mientras las notas de varios acordes quepan en una mano quieta, cada tecla conserva su dedo. */
function lines<T extends Item>(notes: T[]) {
  for (const n of notes) if (n.fx) n.f = n.fx;
  const by = new Map<number, T[]>();
  for (const n of notes) if (n.line && !n.f) (by.get(n.ci) || by.set(n.ci, []).get(n.ci)!).push(n);
  let run: T[] = [];
  const keys = (a: T[]) => [...new Set(a.map(n => n.m))].sort((x, y) => x - y);
  const fits = (k: number[]) => k.length <= 5 && k[k.length - 1] - k[0] <= 9 && !!handShape(k, 'R');
  const flush = () => { const k = keys(run), s = run.length && fits(k) ? handShape(k, 'R') : null; if (s) run.forEach(n => { n.f = s[k.indexOf(n.m)] }); run = [] };
  for (const g of by.values()) { if (run.length && !fits(keys([...run, ...g]))) flush(); run.push(...g) }
  flush();
}

/** Pone el dedo a cada nota. Las notas llegan ordenadas por tiempo. */
export function addFingers<T extends Item>(notes: T[]): T[] {
  const slots = new Map<string, T[]>();
  for (const n of notes) { const k = n.ci + n.h; (slots.get(k) || slots.set(k, []).get(k)!).push(n) }
  lines(notes);
  for (const all of slots.values()) {
    const ns = all.filter(n => !n.f);
    if (!ns.length) continue;
    const h = ns[0].h, ms = [...new Set(ns.map(n => n.m))].sort((a, b) => a - b);
    // Acordes enteros que se desplazan (inversiones seguidas): la mano se mueve, cada uno con sus dedos naturales.
    const blocks = [...new Set(ns.map(n => n.t))].map(t => ns.filter(x => x.t === t).map(x => x.m)).filter(b => b.length >= 3);
    const moves = blocks.length > 0 && ms.length > 3 && (ms[ms.length - 1] - ms[0] > 12 || (blocks.flat().length === ns.length && blocks.some(b => Math.min(...b) !== Math.min(...blocks[0]))));
    const shape = moves ? null : handShape(ms, h);
    // Una octava se toca con pulgar y meñique: si la posición fija no lo permite, la mano se mueve.
    const octave = shape && [...new Set(ns.map(n => n.t))].some(t => { const g = ns.filter(x => x.t === t).sort((a, b) => a.m - b.m); return g.length > 1 && g[g.length - 1].m - g[0].m === 12 && Math.abs(shape[ms.indexOf(g[0].m)] - shape[ms.indexOf(g[g.length - 1].m)]) < 4 });
    if (shape && !octave) { ns.forEach(n => { n.f = shape[ms.indexOf(n.m)] }); continue }
    const at: T[][] = [];
    for (const n of ns) { const g = at[at.length - 1]; if (g && Math.abs(g[0].t - n.t) < .02) g.push(n); else at.push([n]) }
    at.forEach(g => g.sort((a, b) => a.m - b.m));
    path(at.map(g => g.map(n => n.m)), h).forEach((f, i) => at[i].forEach((n, j) => { n.f = f[j] }));
  }
  return notes;
}
