import { Fragment } from 'preact';
import type { Block, Example } from '../content';
import { PROGRESSIONS } from '../music/progressions';
import { buildSequence } from '../music/sequence';
import { romanText } from '../music/theory';
import { update } from '../state/store';
import { Icon } from './icons';
import { Hoja } from './Letra';
import type { StageModel } from './model';
import { go } from './router';

/** Texto con **negrita** y _cursiva_. */
export function Rich({ t }: { t: string }) {
  return <>{t.split(/(\*\*.+?\*\*|_[^_\s][^_]*_)/g).map((x, i) => x.startsWith('**') ? <b key={i}>{x.slice(2, -2)}</b> : /^_.+_$/.test(x) ? <i key={i}>{x.slice(1, -1)}</i> : <Fragment key={i}>{x}</Fragment>)}</>;
}
export function Ex({ e, id, model }: { e: Example; id: string; model: StageModel }) {
  const on = model.running.value === id;
  const link = e.k === 'jam' || e.k === 'family' || e.k === 'go';
  return <button class="ex" aria-pressed={link ? undefined : on} onClick={() => (on && e.k !== 'music' ? model.stop() : model.run(id, e))}>
    {!link && <Icon n={on ? 'stop' : 'play'} s={14} />}{e.l}
  </button>;
}
export function ProgList({ model }: { model: StageModel }) {
  return <ul class="progs">{PROGRESSIONS.map(p => {
    const cfg = { prog: p.id, key: p.k, lh: p.lh, rh: p.rh, bpm: p.bpm, ...(p.id === 'blues' || p.id === 'jazz' ? { swing: .33 } : {}) }, seq = buildSequence(cfg);
    return <li key={p.id}>
      <h3>{p.n}</h3>
      <p class="chain">{seq.chords.map((c, i) => <span key={i}>{c.name}<small>{romanText(c.c.tok)}</small></span>)}</p>
      <p>{p.d}{p.ej && <span class="mute"> Suena en {p.ej}.</span>}</p>
      <div class="exs"><Ex e={{ l: 'Escuchar', k: 'music', cfg }} id={'pl-' + p.id} model={model} /><button class="ex" onClick={() => { update(() => ({ draft: cfg })); go('crear') }}>Llevar al Jam</button></div>
    </li>;
  })}</ul>;
}
/** Las dos manos vistas desde arriba, con cada dedo numerado. */
function Hands2() {
  const H = [58, 84, 94, 86, 62], names = ['pulgar', 'índice', 'corazón', 'anular', 'meñique'];
  const hand = (left: boolean) => <figure><svg viewBox="0 0 200 190" role="img" aria-label={`Mano ${left ? 'izquierda' : 'derecha'}: ${names.map((n, i) => `${i + 1}, ${n}`).join('; ')}`}>
    <g transform={left ? 'translate(200 0) scale(-1 1)' : undefined}>
      <rect x="50" y="96" width="128" height="86" rx="34" fill={left ? '#59bdff' : '#ffc629'} />
      {H.map((h, i) => i ? <rect key={i} x={50 + (i - 1) * 33} y={112 - h} width="28" height={h + 30} rx="14" fill={left ? '#59bdff' : '#ffc629'} /> : <rect key={i} x="16" y="86" width="28" height="82" rx="14" transform="rotate(-32 30 127)" fill={left ? '#59bdff' : '#ffc629'} />)}</g>
    {H.map((h, i) => { const x = i ? 64 + (i - 1) * 33 : 16, y = i ? 130 - h : 102; return <text key={i} x={left ? 200 - x : x} y={y + 7} text-anchor="middle" font-size="20" font-weight="800" fill="#2a0a16">{i + 1}</text> })}
  </svg><figcaption>{left ? 'Izquierda' : 'Derecha'}</figcaption></figure>;
  return <div class="hands3">{hand(true)}{hand(false)}</div>;
}
export function Blocks({ body, model, k = '' }: { body: Block[]; model: StageModel; k?: string }) {
  return <div class="prose">{body.map((b, i) => {
    if ('p' in b) return <p key={i}><Rich t={b.p} /></p>;
    if ('h' in b) return <h3 key={i}>{b.h}</h3>;
    if ('ex' in b) return <div key={i} class="exs">{b.ex.map((e, j) => <Ex key={j} e={e} id={`${k}${i}.${j}`} model={model} />)}</div>;
    if ('li' in b) return <ul key={i} class="items">{b.li.map((l, j) => <li key={j}><span><Rich t={l.t} /></span>{l.ex && <span class="exs">{l.ex.map((e, q) => <Ex key={q} e={e} id={`${k}${i}.${j}.${q}`} model={model} />)}</span>}</li>)}</ul>;
    if ('hoja' in b) return <Hoja key={i} lines={b.hoja} />;
    if ('hands' in b) return <Hands2 key={i} />;
    if ('table' in b) return <div key={i} class="scroll"><table><thead><tr>{b.table.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead><tbody>{b.table.rows.map((r, j) => <tr key={j}>{r.map((c, q) => <td key={q}><Rich t={c} /></td>)}</tr>)}</tbody></table></div>;
    return <ProgList key={i} model={model} />;
  })}</div>;
}
