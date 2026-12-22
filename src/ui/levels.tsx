/** Moverse por la ruta desde cualquier sitio: fila de números y panel con todos los pasos. */
import { signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { BLOCKS, LEVELS } from '../content';
import { stopAll } from '../audio/player';
import { currentLevel, levelDone } from '../state/session';
import { state } from '../state/store';
import { Icon } from './icons';
import { go } from './router';

/** Un botón por nivel. El color dice cuánto hay hecho; el marco, por dónde vas. */
export function LevelRow({ at }: { at?: number }) {
  const s = state.value, cur = currentLevel(s);
  return <nav class="jump" aria-label="Ir a un nivel">{LEVELS.map(l => {
    const n = l.steps.filter(x => s.done[x.id]).length;
    return <a key={l.n} href={'#nivel-' + l.n} title={l.title} data-done={levelDone(s, l.n)} data-now={l.n === cur} aria-current={l.n === at ? 'page' : undefined}
      aria-label={`Nivel ${l.n}: ${l.title}. ${n} de ${l.steps.length} pasos hechos${l.n === cur ? '. Vas por aquí' : ''}`} style={`--p:${n / l.steps.length * 100}%`}>{l.n}</a>;
  })}</nav>;
}

const open = signal<{ level: number; step?: string } | null>(null);
export const openLevels = (level: number, step?: string) => { stopAll(); open.value = { level, step } };
export function LevelPanel() {
  const ref = useRef<HTMLDialogElement>(null), o = open.value, s = state.value;
  useEffect(() => {
    const d = ref.current!;
    if (o && !d.open) { d.showModal(); d.querySelector('[open]')?.scrollIntoView({ block: 'start' }) } else if (!o && d.open) d.close();
  }, [o]);
  const to = (r: string) => { open.value = null; go(r) };
  return <dialog ref={ref} class="panel" aria-label="Todos los niveles" onClose={() => { open.value = null }} onClick={e => { if (e.target === ref.current) open.value = null }}>
    {o && <div>
      <header><h2>Ir a otro paso</h2><button class="ic" aria-label="Cerrar" onClick={() => { open.value = null }}><Icon n="close" /></button></header>
      {BLOCKS.map((b, i) => <section key={i}><h3>{b.title}</h3>{LEVELS.filter(l => l.block === i).map(l => <details key={l.n} open={l.n === o.level}>
        <summary><b>{l.n}</b><span>{l.title}</span><small>{l.steps.filter(x => s.done[x.id]).length}/{l.steps.length}</small></summary>
        <ol>{l.steps.map(x => <li key={x.id}><button aria-current={x.id === o.step ? 'step' : undefined} onClick={() => to('paso-' + x.id)}><span class="tick" data-done={!!s.done[x.id]}>{s.done[x.id] && <Icon n="check" s={14} />}</span>{x.title}{s.tempos[x.id] && <small>{s.tempos[x.id].last} ppm</small>}</button></li>)}</ol>
      </details>)}</section>)}
    </div>}
  </dialog>;
}
