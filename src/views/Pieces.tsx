/** Piezas: tu repertorio, por partes. Cada parte se abre al aprender lo que usa. */
import { useSignal } from '@preact/signals';
import { useEffect, useMemo } from 'preact/hooks';
import { Player, stopAll } from '../audio/player';
import { ROMANS_FROM, stepById } from '../content';
import { missing, partDone, partOpen, PIECES, progressOf, type Piece, type Progress } from '../content/pieces';
import { sheetFor } from '../content/sheets';
import { LEFT, RIGHT } from '../music/patterns';
import type { MusicConfig } from '../music/sequence';
import { markSession, saveTempo, state, togglePart, touchPiece } from '../state/store';
import { currentLevel } from '../state/session';
import { Icon } from '../ui/icons';
import { leave } from '../ui/router';
import { toast } from '../ui/toast';
import { grooveFor, Performance } from './Step';

const Holes = ({ p }: { p: Piece }) => { const s = state.value; return <span class="holes" aria-hidden="true">{p.parts.map((_, i) => <i key={i} data-done={partDone(s, p, i)} data-open={partOpen(s, p, i)} />)}</span> };
const say = (x: Progress) => x.done === x.total ? 'Te sale entera' : x.open === x.total ? (x.total > 1 ? `La puedes tocar entera${x.done ? `. Te salen ${x.done} de ${x.total} partes` : ''}` : 'La puedes tocar')
  : x.open ? `${x.open} de ${x.total} partes abiertas` : `Empieza en el nivel ${x.next!.level}`;
export function PieceRow({ x }: { x: Progress }) {
  return <li><a href={'#pieza-' + x.piece.id} aria-label={`${x.piece.title}. ${say(x)}`}><Icon n={x.open ? 'play' : 'piezas'} s={18} /><span class="t"><b>{x.piece.title}</b><span>{x.piece.mood}</span><Holes p={x.piece} /></span><span class="st">{say(x)}</span></a>
    {x.open < x.total && x.next && <a class="need" href={'#' + x.next.route}>Para abrir más: {x.next.title}</a>}</li>;
}
export function Pieces() {
  const s = state.value, all = PIECES.map(p => progressOf(s, p)), jams = s.jams;
  const groups: [string, string, Progress[]][] = [
    ['Las puedes tocar enteras', '', all.filter(x => x.open === x.total)],
    ['Ya puedes empezarlas', 'Tienes partes abiertas. El resto se abre al aprender lo que falta.', all.filter(x => x.open && x.open < x.total).sort((a, b) => b.open / b.total - a.open / a.total)],
    ['Las siguientes', 'Escúchalas cuando quieras y elige una meta.', all.filter(x => !x.open).sort((a, b) => a.next!.level - b.next!.level)]
  ];
  return <div class="page wide">
    <h1>Piezas</h1>
    <p class="lead">Se aprenden por partes. Cada parte se abre en cuanto sabes lo que usa, así que puedes tocar varias mucho antes de acabar la ruta.</p>
    <p class="key" aria-hidden="true"><span class="holes"><i data-done="true" /></span> Te sale <span class="holes"><i data-open="true" /></span> Abierta <span class="holes"><i /></span> Por aprender</p>
    {groups.map(([h, t, l]) => l.length > 0 && <section class="pieces" key={h}><h2>{h}</h2>{t && <p>{t}</p>}<ul class="rep">{l.map(x => <PieceRow key={x.piece.id} x={x} />)}</ul></section>)}
    <section class="pieces"><h2>Las tuyas</h2>{jams.length ? <ul class="rep">{jams.map(j => <li key={j.id}><a href={'#chuleta-jam-' + j.id}><Icon n="jam" s={18} /><span class="t"><b>{j.name}</b><span>Tu jam, con su chuleta</span></span></a></li>)}</ul>
      : <p>Cuando crees una progresión en el Jam y la guardes, aparecerá aquí. <a href="#crear">Crear la primera</a></p>}</section>
  </div>;
}

type Pick = 'all' | 'mine' | number;
export function PieceParts({ piece }: { piece: Piece }) {
  const s = state.value, multi = piece.parts.length > 1, x = progressOf(s, piece), some = x.open > 0 && x.open < x.total;
  const sel = useSignal<Pick>(some ? 'mine' : 'all');
  const cfg = useMemo<MusicConfig>(() => {
    const m = piece.music, ix = piece.parts.map((_, i) => i).filter(i => sel.value === 'all' || (sel.value === 'mine' ? partOpen(state.peek(), piece, i) : i === sel.value));
    const base = { ...m, drums: grooveFor(m) };
    return multi ? { ...base, arr: ix.map(i => piece.parts[i]), end: sel.value === 'all' ? m.end : undefined } : base;
  }, [sel.value]);
  const player = useMemo(() => {
    const p = new Player(cfg), t = state.peek().tempos[piece.id];
    p.you.value = x.open ? cfg.letters ? 'both' : 'R' : null;
    p.drums.value = !!cfg.letters;
    p.speed.value = t ? Math.max(.4, Math.min(1.3, t.last / cfg.bpm)) : x.open ? .8 : 1;
    return p;
  }, [cfg]);
  useEffect(() => () => stopAll(), []);
  const choose = (v: Pick) => { stopAll(); sel.value = v };
  const bpm = player.lapBpm.value || 0, sheet = sheetFor(piece.music);
  const end = () => {
    if (bpm) saveTempo(piece.id, bpm);
    touchPiece(piece.id); markSession('warm-' + piece.id); markSession('free');
    toast(bpm ? `Pieza repasada a ${bpm} ppm.` : 'Pieza repasada.'); leave('piezas');
  };
  const romans = currentLevel(s) >= ROMANS_FROM || !!s.done.familia;
  return <article class="step" data-playing={!!player.active.value}>
    <header class="bar"><button class="ic" aria-label="Salir de la pieza" onClick={() => leave('piezas')}><Icon n="close" /></button>
      <p class="where">{piece.title}</p><button class="btn small go" onClick={end}><Icon n="check" s={18} /> {bpm ? `Hecho a ${bpm}` : 'Hecho'}</button></header>
    <div class="read">
      <h1>{piece.title}</h1><p class="lead">{piece.mood}</p>
      {multi && <div class="chips"><button aria-pressed={sel.value === 'all'} onClick={() => choose('all')}>Entera</button>{some && <button aria-pressed={sel.value === 'mine'} onClick={() => choose('mine')}>Solo lo que sé</button>}</div>}
      <ol class="partlist">{piece.parts.map((p, i) => {
        const need = missing(s, piece, i), open = !need.length, done = partDone(s, piece, i), fixed = !!(piece.step && s.done[piece.step]);
        return <li key={i} data-open={open} aria-current={sel.value === i ? 'true' : undefined}>
          {multi ? <button class="pt" aria-pressed={sel.value === i} onClick={() => choose(i)}><b>{p.lab}</b><span>{p.t}</span></button> : <div class="pt"><b>{p.lab}</b><span>{p.t}</span></div>}
          <p class="hands2"><span><i class="l" />{LEFT[p.lh]?.n}</span><span><i class="r" />{RIGHT[p.rh]?.n}</span></p>
          {open ? <label class="check"><input type="checkbox" checked={done} disabled={fixed} onChange={() => togglePart(piece.id, i)} /> Me sale</label>
            : <p class="need2">Te falta: {need.map((l, k) => <span key={l.route}>{k > 0 && ', '}<a href={'#' + l.route}>{l.title}</a> (nivel {l.level})</span>)}</p>}
        </li> })}</ol>
      {!x.open && <p>Aún no has aprendido sus técnicas, pero puedes escucharla entera o ver cómo caen las notas.</p>}
      {piece.step && !s.done[piece.step] && <p><a href={'#paso-' + piece.step}>En la ruta: nivel {stepById(piece.step)!.level.n}</a></p>}
      {sheet && <p><a href={'#chuleta-' + sheet.id}>Chuleta: {sheet.title}</a></p>}
    </div>
    <div class="field"><Performance key={String(sel.value)} player={player} romans={romans} onPlay={() => { if (x.open) touchPiece(piece.id) }} /></div>
  </article>;
}
