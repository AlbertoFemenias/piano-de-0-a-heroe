/** Un paso de la ruta o una pieza: texto, objetivo y escenario para tocarlo. */
import { useSignal } from '@preact/signals';
import { useEffect, useMemo } from 'preact/hooks';
import { chapterById, KIND_NAMES, LEVELS, pieceOf, stepById, type StepRef } from '../content';
import { Player, stopAll } from '../audio/player';
import { RIGHT } from '../music/patterns';
import { keyRange, type MusicConfig } from '../music/sequence';
import { completeStep, isDone, markSession, settings, state, touchPiece, undoStep } from '../state/store';
import { nextStep } from '../state/session';
import { Game } from './Game';
import { Icon } from '../ui/icons';
import { rangeOf, StageModel } from '../ui/model';
import { back, go } from '../ui/router';
import { Stage } from '../ui/Stage';
import { Blocks } from '../ui/Text';
import { toast } from '../ui/toast';
import { ChordStrip, Hands, PlayButton, Speed, Toggles } from '../ui/Transport';

const improvises = (rh: string) => ['impro', 'imp5', 'mix6'].includes(rh);

/** Escenario de una pieza con todos sus controles. */
export function Performance({ player, romans, onPlay }: { player: Player; romans: boolean; onPlay?: () => void }) {
  const range = useMemo(() => keyRange([...player.notes(0), ...player.notes(1)]), [player]);
  const play = () => { onPlay?.(); void player.play({ countIn: settings.value.countIn, guide: settings.value.guide }) };
  const cfg = player.cfg, sec = player.seq.chords[Math.max(0, player.chord.value)];
  const scale = (cfg.arr ? improvises(sec.rhp) : improvises(cfg.rh) || cfg.rh === 'none') && player.you.value && player.you.value !== 'L'
    ? { root: player.seq.key.pc, iv: cfg.rh === 'none' && player.seq.chords.length === 1 ? [0, 2, 4, 7, 9] : player.seq.scale } : null;
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.code === 'Space' && !/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test((document.activeElement as HTMLElement)?.tagName)) { e.preventDefault(); if (player.active.value) player.stop(); else play() } };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [player]);
  return <div class="perf">
    {cfg.arr && <p class="now"><b>{sec.sec}</b> {sec.rhp === 'none' ? 'solo la izquierda' : (RIGHT[sec.rhp] || RIGHT.none).n.toLowerCase()}</p>}
    <ChordStrip player={player} romans={romans} />
    <Stage player={player} range={range} romans={romans} scale={scale} />
    <div class="transport">
      <PlayButton player={player} onPlay={play} big />
      <Hands player={player} />
      <Speed player={player} />
      <Toggles player={player} />
    </div>
  </div>;
}

/** Batería que acompaña bien a cada paso; empieza apagada. */
const grooveFor = (m: MusicConfig) => m.meter === 6 ? 'seis' : m.prog === 'blues' ? 'shuffle' : m.prog === 'jazz' ? 'jazz' : m.prog === 'andaluza' ? 'rumba' : m.rh === 'cont' ? 'reggae' : m.rh === 'roll' ? 'lofi' : m.bpm > 100 ? 'rock' : m.rh === 'sinc' || m.lh === 'tresillo' ? 'pop' : 'balada';

function makePlayer(ref: StepRef, piece: boolean) {
  const { step } = ref, m = step.music!, p = new Player({ ...m, drums: grooveFor(m) });
  p.you.value = piece ? 'both' : step.you ?? null;
  p.speed.value = piece ? 1 : step.speed ?? 1;
  return p;
}

export function StepView({ id }: { id: string }) {
  const ref = stepById(id);
  if (!ref) return <Missing />;
  return <StepBody key={id} data={ref} />;
}
function StepBody({ data }: { data: StepRef }) {
  const { step, level, index } = data;
  const player = useMemo(() => (step.music ? makePlayer(data, false) : null), []);
  const model = useMemo(() => new StageModel(), []);
  const range = useMemo(() => rangeOf(step.body), []);
  const finished = useSignal(false);
  useEffect(() => () => { model.clear(); stopAll() }, []);
  const romans = level.n >= 6, playing = !!player?.active.value, done = isDone(step.id);
  const following = level.steps[index + 1];

  const complete = () => {
    stopAll(); model.clear();
    const wasDone = isDone(step.id);
    completeStep(step.id);
    if (step.kind === 'piece') touchPiece(step.id);
    if (!following && !wasDone) { finished.value = true; return }
    const n = following || nextStep(state.value)?.step;
    if (!n) { go('hoy'); return }
    if (!wasDone) toast('Paso hecho.', () => { undoStep(step.id); go('paso-' + step.id) });
    go('paso-' + n.id);
  };
  if (finished.value) return <LevelEnd data={data} />;

  const kind = <p class={'kind ' + step.kind}>{KIND_NAMES[step.kind]}</p>;
  return <article class="step" data-playing={playing} data-kind={step.kind}>
    <header class="bar">
      <button class="ic" aria-label="Salir del paso" onClick={() => back('nivel-' + level.n)}><Icon n="close" /></button>
      <a class="where" href={'#nivel-' + level.n}>Nivel {level.n}<span>: {level.title}</span></a>
      <ol class="holes" aria-label={`Paso ${index + 1} de ${level.steps.length}`}>{level.steps.map((s, i) => <li key={s.id}><a href={'#paso-' + s.id} aria-label={`Paso ${i + 1}: ${s.title}${isDone(s.id) ? ', hecho' : ''}`} aria-current={i === index ? 'step' : undefined} data-done={isDone(s.id)} /></li>)}</ol>
    </header>
    <div class="read">
      {kind}
      <h1>{step.title}</h1>
      <Blocks body={step.body} model={model} />
      {step.goal && <p class="goal"><b>Objetivo</b> {step.goal}</p>}
      {step.theory && <p><a href={'#teoria-' + step.theory}>Más detalle en Teoría: {chapterById(step.theory)!.title}</a></p>}
      {step.jam && <p><button class="btn alt" onClick={() => go('crear')}>Abrir el Jam para crear</button></p>}
      {!step.quiz && <div class="next"><button class="btn go" onClick={complete}><Icon n="check" /> {done ? 'Siguiente paso' : 'Lo tengo'}</button></div>}
    </div>
    {step.quiz ? <div class="field quizfield"><Game game={step.quiz.game} level={step.quiz.level} target={{ kind: 'streak', n: step.quiz.n, stepId: step.id }} onPass={complete} /></div>
      : player ? <div class="field"><Performance player={player} romans={romans} /></div>
        : <div class="field demo"><Demo model={model} range={range} romans={romans} /></div>}
  </article>;
}

/** Escenario para ejemplos sueltos, con el nombre de lo que suena. */
export function Demo({ model, range, romans }: { model: StageModel; range: [number, number]; romans: boolean }) {
  const p = model.player.value, c = model.caption.value, ch = p && p.active.value ? p.seq.chords[Math.max(0, p.chord.value)] : null;
  const r = useMemo<[number, number]>(() => (p ? keyRange([...p.notes(0), { m: range[0] }, { m: range[1] }]) : range), [p, range[0], range[1]]);
  return <>
    <p class="caption" aria-live="polite">{ch ? <b>{ch.name}</b> : c ? <><b>{c.title}</b> <span>{c.sub}</span></> : 'Pulsa un ejemplo o toca las teclas'}</p>
    <Stage player={p} marks={model.marks} range={r} romans={romans} roll={!!p} />
  </>;
}

function LevelEnd({ data }: { data: StepRef }) {
  const { level, step } = data, next = LEVELS[level.n];
  return <section class="levelend">
    <div class="rain" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={`--x:${(i * 37) % 100};--d:${(i * 13) % 11};--h:${2 + (i * 7) % 6};--c:${i % 3}`} />)}</div>
    <div>
      <h1>Nivel {level.n} terminado</h1>
      <p class="big">«{level.piece}» ya está en tu repertorio.</p>
      {next ? <p>Ahora viene {next.title.charAt(0).toLowerCase() + next.title.slice(1)}. Al final tocarás {next.outcome}.</p> : <p>Has llegado al final de la ruta. Sigue con tu repertorio, el Jam y la sesión de cada día: la música empieza ahora.</p>}
      <div class="row">
        {next && <button class="btn sun" onClick={() => go('paso-' + next.steps[0].id)}>Empezar el nivel {next.n}</button>}
        {step.music && <button class="btn ghost" onClick={() => go('pieza-' + step.id)}>Tocar la pieza entera</button>}
        <button class="btn ghost" onClick={() => go('hoy')}>Volver a Hoy</button>
      </div>
    </div>
  </section>;
}

/** Una pieza del repertorio, a pantalla completa. */
export function PieceView({ id }: { id: string }) {
  const ref = stepById(id), player = useMemo(() => (ref?.step.music ? makePlayer(ref, true) : null), [id]);
  useEffect(() => () => stopAll(), []);
  if (!ref || !LEVELS.some(l => pieceOf(l).id === id)) return <Missing />;
  const end = () => { touchPiece(id); markSession('warm-' + id); toast('Pieza repasada.'); back('hoy') };
  return <article class="step piece" data-playing={!!player?.active.value}>
    <header class="bar"><button class="ic" aria-label="Salir de la pieza" onClick={() => back('hoy')}><Icon n="close" /></button>
      <p class="where">{ref.level.piece}</p><button class="btn small go" onClick={end}><Icon n="check" s={18} /> Hecho</button></header>
    {player ? <div class="field"><Performance player={player} romans={ref.level.n >= 6} onPlay={() => touchPiece(id)} /></div>
      : <div class="read"><h1>{ref.level.piece}</h1><p>Esta pieza es tuya: la creaste en el Jam. Ábrelo y elige una de tus jams guardadas.</p><p><a class="btn" href="#crear">Abrir el Jam</a></p></div>}
  </article>;
}
export const Missing = () => <section class="page"><h1>Esta página no existe</h1><p>Puede que el enlace sea de una versión anterior.</p><p><a class="btn" href="#hoy">Ir a Hoy</a></p></section>;
