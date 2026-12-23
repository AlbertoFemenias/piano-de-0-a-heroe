import { BLOCKS, KIND_NAMES, LEVELS } from '../content';
import { currentLevel, levelDone, nextStep } from '../state/session';
import { state } from '../state/store';
import { Icon } from '../ui/icons';
import { LevelRow } from '../ui/levels';
import { Missing } from './Step';

export function RouteView() {
  const s = state.value, cur = currentLevel(s), next = nextStep(s);
  return <div class="page wide">
    <h1>La ruta</h1>
    <p class="lead">{LEVELS.length} niveles. Cada uno trae una idea nueva y acaba en una pieza que ya puedes tocar. Van en orden, pero nada está cerrado: si algo te suena, salta, y vuelve atrás cuando quieras.</p>
    <LevelRow />
    {next && <p><a class="btn" href={'#paso-' + next.step.id}>Seguir: {next.step.title}</a></p>}
    {BLOCKS.map((b, i) => <section class="block" key={i}>
      <header><h2>{b.title}</h2><p>{b.desc}</p></header>
      <ol>{LEVELS.filter(l => l.block === i).map(l => <li key={l.n} data-now={l.n === cur} data-done={levelDone(s, l.n)}>
        <a href={'#nivel-' + l.n}>
          <span class="n">{l.n}</span>
          <span class="t"><b>{l.title}</b><span>Tocarás {l.outcome}</span>
            <span class="holes" aria-label={`${l.steps.filter(x => s.done[x.id]).length} de ${l.steps.length} pasos hechos`}>{l.steps.map(x => <i key={x.id} data-k={x.kind} data-done={!!s.done[x.id]} />)}</span></span>
          {l.n === cur && <span class="here">Vas por aquí</span>}
        </a></li>)}</ol>
    </section>)}
  </div>;
}
const TempoTag = ({ id, full }: { id: string; full: number }) => { const t = state.value.tempos[id]; return t ? <span class="ppm" data-ok={t.last >= full}><b>{t.last}</b> de {full} ppm</span> : null };
export function LevelView({ n }: { n: number }) {
  const l = LEVELS[n - 1], s = state.value;
  if (!l) return <Missing />;
  const first = l.steps.find(x => !s.done[x.id]) || l.steps[0];
  return <div class="page">
    <a class="up" href="#ruta"><Icon n="back" s={18} /> La ruta</a>
    <LevelRow at={n} />
    <p class="mute">{BLOCKS[l.block].title}</p>
    <h1>{l.n}. {l.title}</h1>
    <p class="lead">{l.hook}</p>
    <p>Al final tocarás <b>{l.outcome}</b>.</p>
    <p><a class="btn" href={'#paso-' + first.id}>{levelDone(s, n) ? 'Repasar el nivel' : l.steps.some(x => s.done[x.id]) ? 'Seguir' : 'Empezar el nivel'}</a></p>
    <ol class="steps">{l.steps.map(x => <li key={x.id} data-done={!!s.done[x.id]}><a href={'#paso-' + x.id}><span class="hole">{s.done[x.id] && <Icon n="check" s={18} />}</span><span><b>{x.title}</b><small>{KIND_NAMES[x.kind]}</small></span>{x.music && <TempoTag id={x.id} full={x.music.bpm} />}</a></li>)}</ol>
    <nav class="pair">{n > 1 && <a href={'#nivel-' + (n - 1)}>Nivel {n - 1}: {LEVELS[n - 2].title}</a>}{n < LEVELS.length && <a href={'#nivel-' + (n + 1)}>Nivel {n + 1}: {LEVELS[n].title}</a>}</nav>
  </div>;
}
