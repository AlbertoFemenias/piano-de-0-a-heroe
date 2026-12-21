/** Ritmos de batería. Cada fila es un compás dividido en semicorcheas: 0–9 es la intensidad. */
import type { DrumSound } from './engine';

interface Groove { n: string; meter: number; rows: Partial<Record<DrumSound, string>> }
export const GROOVES: Record<string, Groove> = {
  balada: { n: 'Balada', meter: 4, rows: { kick: '8000000060000000', rim: '0000600000006000', shaker: '5030503050305030' } },
  pop: { n: 'Pop', meter: 4, rows: { kick: '9000000090500000', snare: '0000800000008002', hat: '7040704070407050' } },
  rock: { n: 'Rock', meter: 4, rows: { kick: '9000000095000000', snare: '0000900000009000', hat: '8050805080508050' } },
  lofi: { n: 'Lo-fi', meter: 4, rows: { kick: '8000003007000000', brush: '0000900000009000', hat: '5030502050305030' } },
  shuffle: { n: 'Shuffle', meter: 4, rows: { kick: '8000000070000000', snare: '0000700000007000', hat: '8000806080008060' } },
  jazz: { n: 'Escobillas', meter: 4, rows: { kick: '4000300040003000', hat: '0000700000007000', brush: '7000805070008050' } },
  bossa: { n: 'Bossa', meter: 4, rows: { kick: '7000006070000060', rim: '7000007000700000', shaker: '6030503060305030' } },
  rumba: { n: 'Palmas', meter: 4, rows: { kick: '7000000060000000', clap: '7000007000006000', rim: '0040003000400030' } },
  reggae: { n: 'Reggae', meter: 4, rows: { kick: '0000000090000000', rim: '0000000080000000', hat: '0060005000600050' } },
  vals: { n: 'Vals', meter: 3, rows: { kick: '700000000000', brush: '000060006000' } },
  seis: { n: 'Seis suave', meter: 6, rows: { kick: '700000000000000000000000', shaker: '600040004000500040004000' } }
};

export interface DrumHit { s: DrumSound; t: number; v: number }
export function grooveHits(id: string | undefined, meter: number): DrumHit[] {
  const g = id ? GROOVES[id] : undefined;
  if (!g || g.meter !== meter) return [];
  return Object.entries(g.rows).flatMap(([s, row]) => [...row!].map((c, i) => ({ s: s as DrumSound, t: i / 4, v: +c / 9 })).filter(h => h.v));
}
