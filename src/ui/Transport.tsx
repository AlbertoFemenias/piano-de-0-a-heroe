/** Controles de una pieza: quién toca qué, velocidad, bucle y ayudas. */
import type { Player, You } from '../audio/player';
import { pianoProgress, pianoState } from '../audio/engine';
import { inLetters, romanText } from '../music/theory';
import { setSettings, settings } from '../state/store';
import { Icon } from './icons';

const HANDS: [You, string, string][] = [[null, 'Nada', ''], ['L', 'Izquierda', 'l'], ['R', 'Derecha', 'r'], ['both', 'Las dos', 'b']];
export const handHas = (p: Player) => ({ L: p.notes(0).some(n => n.h === 'L'), R: p.notes(0).some(n => n.h === 'R') });

export function Hands({ player }: { player: Player }) {
  return <div class="hands" role="group" aria-label="Yo toco">
    <span class="cap">Yo toco</span>
    <div class="seg">{HANDS.map(([v, n, c]) => <button key={n} class={c} aria-pressed={player.you.value === v} onClick={() => { player.relay.value = false; player.you.value = v }}>{n}</button>)}</div>
  </div>;
}
export function Speed({ player }: { player: Player }) {
  const s = player.speed.value, set = (x: number) => player.setSpeed(Math.round(Math.max(.4, Math.min(1.3, x)) * 20) / 20);
  return <div class="speed" role="group" aria-label="Velocidad">
    <button class="ic" aria-label="Más lento" disabled={s <= .4} onClick={() => set(s - .05)}><Icon n="menos" /></button>
    <button class="val" title="Volver a la velocidad normal" onClick={() => set(s === 1 ? .6 : s < .8 ? .8 : 1)}>
      <b>{s === 1 ? 'Normal' : s === .8 ? 'Media' : s === .6 ? 'Lenta' : Math.round(s * 100) + ' %'}</b><small>{Math.round(player.cfg.bpm * s)} ppm</small></button>
    <button class="ic" aria-label="Más rápido" disabled={s >= 1.3} onClick={() => set(s + .05)}><Icon n="mas" /></button>
  </div>;
}
export function PlayButton({ player, onPlay, big }: { player: Player; onPlay: () => void; big?: boolean }) {
  const st = player.status.value, on = st !== 'stopped';
  return <button class={big ? 'play big' : 'play'} data-on={on} aria-label={on ? 'Parar' : 'Tocar'} onClick={() => (on ? player.stop() : onPlay())}>
    {st === 'preparing' && pianoState.value === 'loading' ? <span class="load">{Math.round(pianoProgress.value * 100)}<small>%</small></span> : <Icon n={on ? 'stop' : 'play'} s={big ? 30 : 24} />}
  </button>;
}
export function Toggles({ player, guide = true, climb = false, relay = false, notes }: { notes?: { on: boolean; set: () => void }; player: Player; guide?: boolean; climb?: boolean; relay?: boolean }) {
  const s = settings.value;
  return <div class="toggles">
    <button class="ic" aria-pressed={player.metro.value} title="Metrónomo" onClick={() => { player.metro.value = !player.metro.value }}><Icon n="metro" /><span>Clic</span></button>
    {player.hasDrums && <button class="ic" aria-pressed={player.drums.value} title="Batería" onClick={() => { player.drums.value = !player.drums.value }}><Icon n="tambor" /><span>Batería</span></button>}
    {guide && <button class="ic" aria-pressed={s.guide} title="Oír bajito lo que me toca" onClick={() => { setSettings({ guide: !s.guide }); player.guide.value = !s.guide }}><Icon n="guia" /><span>Guía</span></button>}
    <button class="ic" aria-pressed={s.fingers} title="Número de dedo en cada nota: 1 es el pulgar" onClick={() => setSettings({ fingers: !s.fingers })}><Icon n="mano" /><span>Dedos</span></button>
    {relay && <button class="ic" aria-pressed={player.relay.value} title="Una vuelta la derecha, otra la izquierda y después las dos" onClick={() => { player.relay.value = !player.relay.value; if (!player.relay.value) player.you.value = 'both' }}><Icon n="bucle" /><span>Turnos</span></button>}
    {notes && <button class="ic" aria-pressed={notes.on} title="Ver dónde va cada nota en vez de la letra" onClick={notes.set}><Icon n="piezas" /><span>Notas</span></button>}
    {climb && <button class="ic" aria-pressed={player.climb.value} title="Sube un 5 % cada dos vueltas, hasta la velocidad normal" onClick={() => { player.climb.value = !player.climb.value }}><Icon n="subir" /><span>Subir</span></button>}
  </div>;
}
/** Los acordes en orden. Tocar uno repite solo ese tramo; tocar otro lo alarga hasta él. */
export function ChordStrip({ player, romans }: { player: Player; romans: boolean }) {
  const seq = player.seq, cur = player.chord.value, r = player.region.value;
  const now = Math.max(0, cur), sec = seq.chords[now].si, shown = seq.ends ? seq.chords.map((c, i) => ({ c, i })).filter(x => x.c.si === sec) : seq.chords.map((c, i) => ({ c, i }));
  // En las partes que repiten la progresión se enseña una sola vuelta.
  // La vuelta en curso: del último primer acorde al siguiente. Cada parte puede tener los suyos.
  let from = shown.findIndex(x => x.i === now);
  while (from > 0 && shown[from].c.k !== 0) from--;
  const to = shown.findIndex((x, i) => i > from && x.c.k === 0);
  const view = seq.ends && shown[0].c.k >= 0 ? shown.slice(from, to < 0 ? undefined : to) : shown;
  const click = (i: number) => {
    if (!r) player.setRegion([i, i]);
    else if (r[0] === i && r[1] === i) player.setRegion(null);
    else if (i < r[0]) player.setRegion([i, r[1]]);
    else if (i > r[1]) player.setRegion([r[0], i]);
    else player.setRegion([i, i]);
  };
  return <div class="strip" data-loop={!!r}>
    <div class="chords" style={`--n:${view.length}`}>{view.map(({ c, i }) => <button key={i} aria-current={cur === i} aria-pressed={!!r && i >= r[0] && i <= r[1]} title="Repetir este acorde" onClick={() => click(i)}>
      <b>{player.cfg.letters ? inLetters(c.name) : c.name}</b>{romans && <small>{romanText(c.c.tok)}</small>}</button>)}</div>
    {r && <button class="unloop" onClick={() => player.setRegion(null)}><Icon n="bucle" s={16} /> Quitar bucle</button>}
  </div>;
}
