/** Un paso de la ruta o una pieza: texto, objetivo y escenario para tocarlo. */
import { useSignal } from '@preact/signals';
import { useEffect, useMemo } from 'preact/hooks';
import { ALL_STEPS, chapterById, KIND_NAMES, LEVELS, pieceOf, stepById, type StepRef, ROMANS_FROM } from '../content';
import { Player, stopAll } from '../audio/player';
import { RIGHT } from '../music/patterns';
import { keyRange, type MusicConfig } from '../music/sequence';
import { completeStep, isDone, markSession, rateStep, type Feel, saveTempo, settings, state, touchPiece, undoStep, type Tempo } from '../state/store';
import { nextStep } from '../state/session';
import { opened, pieceById } from '../content/pieces';
import { videoFor } from '../content/videos';
import { Game } from './Game';
import { PieceParts } from './Pieces';
import { Icon } from '../ui/icons';
import { rangeOf, StageModel } from '../ui/model';
import { sheetFor } from '../content/sheets';
import { go, leave, origin } from '../ui/router';
import { openLevels } from '../ui/levels';
import { Letra } from '../ui/Letra';
import { Stage } from '../ui/Stage';
import { Blocks } from '../ui/Text';
import { toast } from '../ui/toast';
import { ChordStrip, Hands, PlayButton, Speed, Toggles } from '../ui/Transport';

const improvises = (rh: string) => ['impro', 'imp5', 'mix6', 'improsi', 'improt', 'una', 'responde', 'imp3', 'fraseV'].includes(rh);

/** Escenario de una pieza con todos sus controles. */
export function Performance({ player, romans, onPlay, relay, mix }: { mix?: boolean; player: Player; romans: boolean; onPlay?: () => void; relay?: boolean }) {
  const range = useMemo(() => keyRange([...player.notes(0), ...player.notes(1), ...(Array.isArray(player.cfg.pool) ? player.cfg.pool.map(m => ({ m })) : [])]), [player]);
  const sung = player.seq.chords.some(c => c.ly), notes = useSignal(false), reading = sung && !notes.value;
  const play = () => {
    // Otro orden cada vez, sin repetir la que abría.
    if (mix && player.cfg.arr && !player.region.value) { const a = player.cfg.arr, first = 1 + Math.floor(Math.random() * (a.length - 1)), rest = a.filter((_, i) => i !== first).sort(() => Math.random() - .5); player.load({ ...player.cfg, arr: [a[first], ...rest] }) }
    onPlay?.(); void player.play({ countIn: settings.value.countIn, guide: settings.value.guide }) };
  const cfg = player.cfg, st = player.status.value, sec = player.seq.chords[Math.max(0, player.chord.value)];
  const scale = (cfg.arr ? improvises(sec.rhp) : improvises(cfg.rh) || cfg.rh === 'none') && player.you.value && player.you.value !== 'L'
    ? { chord: cfg.pool === 'acorde', keys: Array.isArray(cfg.pool) ? cfg.pool : undefined, root: player.seq.key.pc, iv: cfg.rh === 'none' && player.seq.chords.length === 1 ? [0, 2, 4, 7, 9] : player.seq.scale } : null;
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.code === 'Space' && !/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test((document.activeElement as HTMLElement)?.tagName)) { e.preventDefault(); if (player.active.value) player.stop(); else play() } };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [player]);
  return <div class="perf" data-letra={reading}>
    {(cfg.arr || st !== 'stopped') && <p class="now">{cfg.arr && <><b>{sec.sec}</b> {mix ? '' : sec.rhp === 'none' ? 'solo la izquierda' : (RIGHT[sec.rhp] || RIGHT.none).n.toLowerCase()}</>}{!cfg.arr && <b>{st === 'counting' ? 'Prepárate' : `Vuelta ${player.laps.value + 1}`}</b>}{!cfg.arr && player.relay.value && <> {['solo la derecha', 'solo la izquierda'][player.laps.value] || 'las dos juntas'}</>}</p>}
    <ChordStrip player={player} romans={romans} />
    {reading && <Letra player={player} />}
    <Stage key={String(reading)} player={player} range={range} romans={romans} scale={scale} roll={!reading} blind={reading} />
    <div class="transport">
      <PlayButton player={player} onPlay={play} big />
      <Hands player={player} />
      <Speed player={player} />
      <Toggles player={player} climb={!relay && !sung} relay={relay} notes={sung ? { on: notes.value, set: () => { notes.value = !notes.value } } : undefined} />
    </div>
  </div>;
}

const sheetMin = (m?: MusicConfig) => sheetFor(m)?.level ?? 99;
/** Batería que acompaña bien a cada paso; empieza apagada. */
export const grooveFor = (m: MusicConfig) => m.meter === 6 ? 'seis' : m.prog === 'blues' ? 'shuffle' : m.prog === 'jazz' ? 'jazz' : m.prog === 'andaluza' ? 'rumba' : m.rh === 'cont' ? 'reggae' : m.rh === 'roll' ? 'lofi' : m.bpm > 100 ? 'rock' : m.rh === 'sinc' || m.lh === 'tresillo' ? 'pop' : 'balada';

function makePlayer(ref: StepRef, piece: boolean) {
  const { step } = ref, m = step.music!, p = new Player({ ...m, drums: grooveFor(m) });
  p.you.value = piece ? 'both' : step.you ?? null;
  p.relay.value = !piece && !!step.relay;
  // Leyendo solo se oye lo que toca la persona: la batería marca el pulso.
  p.drums.value = !!m.letters;
  const t = state.peek().tempos[step.id], known = t && t.last / m.bpm;
  p.speed.value = known ? Math.max(.4, Math.min(1.3, known)) : piece ? 1 : step.speed ?? 1;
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
  const romans = level.n >= ROMANS_FROM, playing = !!player?.active.value, done = isDone(step.id);
  const following = level.steps[index + 1], pos = ALL_STEPS.indexOf(data), before = ALL_STEPS[pos - 1]?.step;
  const bpm = player?.lapBpm.value || 0, mark = state.value.tempos[step.id];

  const sheet = level.n >= sheetMin(step.music) ? sheetFor(step.music) : undefined;

  const video = videoFor(step.id);

  const rate = (g: Feel['g']) => {
    rateStep(step.id, g);
    if (g > 1) { complete(g); return }
    // Todavía no: el paso se queda abierto, más despacio, y volverá en la sesión de otro día.
    stopAll(); player!.speed.value = Math.max(.4, Math.round((player!.speed.value - .1) * 100) / 100);
    markSession('repaso-' + step.id);
    toast('Apuntado para repasar. He bajado el tempo: prueba otra vuelta, o sigue y ya volverá.');
  };
  const complete = (g?: Feel['g']) => {
    stopAll(); model.clear(); if (g) markSession('repaso-' + step.id);
    const wasDone = isDone(step.id), before = state.peek();
    completeStep(step.id);
    const parts = opened(before, state.peek()), fresh = parts.length ? ` Se abre «${parts[0].part.lab}», de ${parts[0].piece.title}${parts.length > 1 ? `, y ${parts.length - 1} ${parts.length > 2 ? 'partes' : 'parte'} más` : ''}.` : '';
    if (bpm) saveTempo(step.id, bpm);
    if (step.kind === 'piece') touchPiece(step.id);
    if (!following && !wasDone) { finished.value = true; return }
    // Repasando, se avanza en orden; con pasos nuevos, también, hasta el final del nivel.
    const n = following || (wasDone ? ALL_STEPS[pos + 1]?.step : nextStep(state.value)?.step);
    if (!n) { go('hoy'); return }
    const at = bpm && step.music ? ` a ${bpm} ppm${bpm < step.music.bpm ? ` (el original va a ${step.music.bpm})` : ', el tempo original'}` : '';
    if (!wasDone) toast(`${g === 2 ? 'Casi: lo repasarás otro día' : 'Paso hecho'}${at}.${fresh}`, () => { undoStep(step.id); go('paso-' + step.id) });
    else if (at) toast(`Repasado${at}.`);
    go('paso-' + n.id);
  };
  if (finished.value) return <LevelEnd data={data} />;

  const kind = <p class={'kind ' + step.kind}>{KIND_NAMES[step.kind]}</p>;
  return <article class="step" data-playing={playing} data-kind={step.kind}>
    <header class="bar">
      <button class="ic" aria-label="Salir del paso" onClick={() => (origin.route.startsWith('nivel-') ? go('nivel-' + level.n) : leave('nivel-' + level.n))}><Icon n="close" /></button>
      <button class="where" onClick={() => openLevels(level.n, step.id)}><span>Nivel {level.n}<i>: {level.title}</i></span><Icon n="down" s={18} /></button>
      <ol class="holes" aria-label={`Paso ${index + 1} de ${level.steps.length}`}>{level.steps.map((s, i) => <li key={s.id}><a href={'#paso-' + s.id} aria-label={`Paso ${i + 1}: ${s.title}${isDone(s.id) ? ', hecho' : ''}`} aria-current={i === index ? 'step' : undefined} data-done={isDone(s.id)} /></li>)}</ol>
    </header>
    <div class="read">
      {kind}
      <h1>{step.title}</h1>
      <Blocks body={step.body} model={model} />
      {step.music && <TempoLine full={step.music.bpm} t={mark} />}
      {step.theory && <p><a href={'#teoria-' + step.theory}>Más detalle en Teoría: {chapterById(step.theory)!.title}</a></p>}
      {sheet && <p><a href={'#chuleta-' + sheet.id}>Chuleta: {sheet.title}</a></p>}
      {video && <p><a href="#videos">Vídeo: {video.title}</a></p>}
      {step.jam && <p><button class="btn alt" onClick={() => go('crear')}>Abrir el Jam para crear</button></p>}
      {!step.quiz && <div class="stepways">{before && <a class="prev" href={'#paso-' + before.id}><Icon n="back" s={18} /> Anterior</a>}
        {player && !(done && !bpm) && following && <a class="prev" href={'#paso-' + following.id}>Saltar por ahora</a>}</div>}
      <div class="stepfoot">
        {step.goal && <p class="goal"><b>Objetivo</b> {step.goal}</p>}
        {!step.quiz && (player && !(done && !bpm) ? <div class="next rate" role="group" aria-label="¿Cómo te sale?">
          <button class="btn alt" onClick={() => rate(1)}>Todavía no</button><button class="btn alt" onClick={() => rate(2)}>Casi</button>
          <button class="btn go" onClick={() => rate(3)}><Icon n="check" /> Me sale{bpm ? <small> a {bpm} ppm</small> : ''}</button></div>
          : <div class="next"><button class="btn go" onClick={() => complete()}><Icon n="check" /> {done ? 'Siguiente paso' : 'Lo tengo'}</button></div>)}
      </div>
      {step.quiz && <div class="next quiet">{before && <a class="prev" href={'#paso-' + before.id}><Icon n="back" s={18} /> Anterior</a>}
        {following && <a class="prev" href={'#paso-' + following.id}>{done ? 'Siguiente paso' : 'Saltar por ahora'}</a>}</div>}
    </div>
    {step.quiz ? <div class="field quizfield"><Game game={step.quiz.game} level={step.quiz.level} target={{ kind: 'streak', n: step.quiz.n, stepId: step.id }} onPass={() => complete()} /></div>
      : player ? <div class="field"><Performance player={player} romans={romans} relay={step.relay} mix={step.mix} /></div>
        : <div class="field demo"><Demo model={model} range={range} romans={romans} /></div>}
  </article>;
}

/** Lo rápido que ha salido, frente al tempo original. */
function TempoLine({ full, t }: { full: number; t?: Tempo }) {
  return <p class="tempo"><span class="meter" aria-hidden="true"><i style={`width:${Math.min(100, (t?.last || 0) / full * 100)}%`} /></span>
    {t ? <span>Tu tempo: <b>{t.last} ppm</b>{t.best > t.last && `, tu mejor marca ${t.best}`}. {t.last >= full ? 'Ya va a su velocidad.' : `El original va a ${full}.`}</span> : <span>El original va a {full} ppm. Elige tu mano, toca una vuelta entera y se guardará tu tempo.</span>}</p>;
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
  const { level, step } = data, next = LEVELS[level.n], left = level.steps.filter(x => !isDone(x.id)), sure = state.value.feel[step.id]?.g !== 2;
  return <section class="levelend">
    <div class="rain" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={`--x:${(i * 37) % 100};--d:${(i * 13) % 11};--h:${2 + (i * 7) % 6};--c:${i % 3}`} />)}</div>
    <div>
      <h1>{left.length ? 'Has llegado a la pieza' : `Nivel ${level.n} terminado`}</h1>
      <p class="big">«{level.piece}» {sure ? 'ya es tuya' : 'casi es tuya: volverá a salir en Hoy'}. La tienes en <a class="inv" href="#piezas">Piezas</a>.{state.value.tempos[step.id] ? ` La has tocado a ${state.value.tempos[step.id].last} ppm.` : ''}</p>
      {left.length > 0 && <p>De este nivel te {left.length === 1 ? 'queda un paso' : `quedan ${left.length} pasos`}: <a class="inv" href={'#paso-' + left[0].id}>{left[0].title}</a>.</p>}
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
  const piece = pieceById(id);
  if (piece) return <PieceParts piece={piece} />;
  if (!ref || !LEVELS.some(l => pieceOf(l).id === id)) return <Missing />;
  const bpm = player?.lapBpm.value || 0, t = state.value.tempos[id], full = ref.step.music?.bpm || 0;
  const end = () => { if (bpm) saveTempo(id, bpm); touchPiece(id); markSession('warm-' + id); toast(bpm ? `Pieza repasada a ${bpm} ppm.` : 'Pieza repasada.'); leave('hoy') };
  return <article class="step piece" data-playing={!!player?.active.value}>
    <header class="bar"><button class="ic" aria-label="Salir de la pieza" onClick={() => leave('hoy')}><Icon n="close" /></button>
      <p class="where">{ref.level.piece}{t && full > 0 && <small> {t.last} de {full} ppm</small>}</p>{sheetFor(ref.step.music) && <a class="btn small alt" href={'#chuleta-' + sheetFor(ref.step.music)!.id}>Chuleta</a>}<button class="btn small go" onClick={end}><Icon n="check" s={18} /> {bpm ? `Hecho a ${bpm}` : 'Hecho'}</button></header>
    {player ? <div class="field"><Performance player={player} romans={ref.level.n >= ROMANS_FROM} onPlay={() => touchPiece(id)} /></div>
      : <div class="read"><h1>{ref.level.piece}</h1><p>Esta pieza es tuya: la creaste en el Jam. Ábrelo y elige una de tus jams guardadas.</p><p><a class="btn" href="#crear">Abrir el Jam</a></p></div>}
  </article>;
}
export const Missing = () => <section class="page"><h1>Esta página no existe</h1><p>Puede que el enlace sea de una versión anterior.</p><p><a class="btn" href="#hoy">Ir a Hoy</a></p></section>;
