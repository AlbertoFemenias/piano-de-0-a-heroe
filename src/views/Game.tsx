/** Una partida: ronda de ocho preguntas o racha para superar un reto. */
import { signal, useSignal } from '@preact/signals';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { audioTime, click, heardTime, pianoReady, playDrum, playNote, startAudio } from '../audio/engine';
import { stopAll } from '../audio/player';
import { chordName, INVERSIONS, noteName, romanText } from '../music/theory';
import type { GameId, GameLevel } from '../content';
import { checkBuild, checkEcho, checkRhythm, checkVoice, LEVEL_NAMES, makeQuestion, review, type Question, type RhythmQ, type RhythmResult, type VoiceQ } from '../state/games';
import { addPractice, isDone, markSession, state, today, update } from '../state/store';
import { GAME_TITLES } from '../state/session';
import { Icon } from '../ui/icons';
import { go } from '../ui/router';
import { Stage, type Mark } from '../ui/Stage';

export type Target = { kind: 'round'; n: number } | { kind: 'streak'; n: number; stepId: string };
interface Answer { ok: boolean; text: string }

export function Game({ game, level, target, onPass }: { game: GameId; level: GameLevel; target: Target; onPass?: () => void }) {
  const items = () => state.peek().items;
  const fresh = (avoid?: string) => makeQuestion(game, level, items(), today(), Math.random, avoid);
  const q = useSignal<Question>(useMemo(() => fresh(), []));
  const answer = useSignal<Answer | null>(null);
  const results = useSignal<boolean[]>([]);
  const run = useSignal(0), over = useSignal(false), chosen = useSignal<string | null>(null);
  const sel = useMemo(() => signal<Set<number>>(new Set()), []);
  const marks = useMemo(() => signal<Mark[]>([]), []);
  const heard = useSignal(false);
  const tail = useRef(0), played = useRef<number[]>([]), count = useSignal(0);
  useEffect(() => () => { clearTimeout(tail.current); stopAll() }, []);

  const show = () => {
    const x = q.peek();
    if (x.game === 'nombra') marks.value = x.voice.map(m => ({ m, c: 'R', t: '' }));
    else if (x.game === 'conduccion') marks.value = [...x.from.voice.map((m): Mark => ({ m, c: 'gL', t: noteName(m) })), ...[...sel.peek()].map((m): Mark => ({ m, c: 'sel', t: noteName(m) }))];
    else if (x.game === 'eco') marks.value = [{ m: x.notes[0], c: 'gR', t: noteName(x.notes[0]) }];
    else if (x.game === 'construye') marks.value = [...sel.peek()].map(m => ({ m, c: 'sel', t: noteName(m) }));
    else marks.value = [];
  };
  const listen = async () => {
    const x = q.peek();
    stopAll();
    if (!(await startAudio())) return;
    await pianoReady(4000);
    if (q.peek() !== x) return;
    const t = audioTime() + .06;
    heard.value = true;
    if (x.game === 'progresiones') x.chords.forEach((c, i) => [c.bass, ...c.voice].forEach((m, j) => playNote(m, t + i * 1.15, 1.12, j ? .58 : .66)));
    else if (x.game === 'conduccion') x.from.voice.forEach(m => playNote(m, t, 1.5, .6));
    else if (x.game === 'eco') { played.current = []; if (matchMedia('(max-width:999px)').matches) document.querySelector('.game')?.scrollIntoView({ block: 'end', behavior: 'smooth' }); x.notes.forEach((m, i) => playNote(m, t + i * .62, .6, .64)) }
    else if ('voice' in x) { x.voice.forEach(m => playNote(m, t, 1.5, .62)); x.voice.forEach((m, i) => playNote(m, t + 1.6 + i * .3, .9, .56)) }
  };
  const settle = (ok: boolean, text: string) => {
    const key = q.peek().key, id = `${game}.${level}`;
    answer.value = { ok, text };
    results.value = [...results.value, ok];
    run.value = ok ? run.value + 1 : 0;
    update(s => {
      const o = s.scores[id] || { streak: 0, best: 0, ok: 0, total: 0 }, streak = ok ? o.streak + 1 : 0;
      const p: Partial<typeof s> = { items: { ...s.items, [key]: review(s.items[key], ok, today()) }, scores: { ...s.scores, [id]: { streak, best: Math.max(o.best, streak), ok: o.ok + (ok ? 1 : 0), total: o.total + 1 } } };
      if (target.kind === 'streak') p.bestRun = { ...s.bestRun, [target.stepId]: Math.max(s.bestRun[target.stepId] || 0, run.peek()) };
      return p;
    });
    addPractice(0);
  };
  const next = () => {
    if (target.kind === 'round' && results.value.length >= target.n) { over.value = true; markSession('train-' + game); return }
    const old = q.peek().key;
    q.value = fresh(old); answer.value = null; chosen.value = null; sel.value = new Set(); heard.value = false; played.current = []; count.value = 0;
    show();
    if (game === 'eco' || game === 'oido' || game === 'progresiones') void listen();
  };
  const passed = target.kind === 'streak' && run.value >= target.n;
  useEffect(show, []);

  const x = q.value, a = answer.value;
  const pressKey = (m: number) => {
    if (x.game === 'eco') {
      if (answer.peek() || !heard.peek()) return;
      played.current.push(m); count.value = played.current.length;
      if (played.current.length < x.notes.length) return;
      const v = checkEcho(x, played.current, noteName);
      marks.value = [...new Set(v.good)].map(k => ({ m: k, c: 'ok', t: noteName(k) }));
      settle(v.ok, v.text);
      return;
    }
    if (answer.peek() || (x.game !== 'construye' && x.game !== 'conduccion')) return;
    const s = new Set(sel.peek());
    if (s.has(m)) s.delete(m); else s.add(m);
    sel.value = s; show();
  };
  const check = () => {
    if (x.game !== 'construye' && x.game !== 'conduccion') return;
    const v = x.game === 'construye' ? checkBuild(x, [...sel.value], noteName) : checkVoice(x as VoiceQ, [...sel.value], noteName);
    marks.value = [...v.good.map((m): Mark => ({ m, c: 'ok' })), ...v.bad.map((m): Mark => ({ m, c: 'bad' }))];
    if (v.ok) { const t = audioTime() + .03; [...sel.value].forEach(m => playNote(m, t, 1.2, .6)) }
    settle(v.ok, v.text);
  };
  const solve = () => {
    const v = x.game === 'conduccion' ? x.solution : 'voice' in x ? x.voice : [];
    marks.value = v.map(m => ({ m, c: 'ok' }));
    const t = audioTime() + .05; v.forEach(m => playNote(m, t, 1.4, .6));
  };
  const choose = (o: string) => {
    if (answer.value || !('answer' in x)) return;
    chosen.value = o;
    const ok = o === x.answer;
    if (x.game === 'nombra' || x.game === 'oido' || x.game === 'cifrado') marks.value = x.voice.map(m => ({ m, c: 'ok' }));
    settle(ok, x.game === 'cifrado' ? `${x.shown} es ${x.answer}.` : x.game === 'oido' ? `Era ${x.name}.` : x.game === 'progresiones' ? `${x.answer}: ${x.chords.map(c => c.name).join(' – ')} (${x.chords.map(c => romanText(c.rom)).join('–')}).` : `Es ${x.answer}.`);
  };

  if (over.value) return <RoundEnd game={game} level={level} results={results.value} again={() => { results.value = []; over.value = false; next() }} />;
  if (passed && a) return <div class="game"><div class="result"><p class="huge">{target.n} de {target.n}</p><h2>Reto superado</h2><p>{a.text}</p><button class="btn sun" onClick={onPass}>{isDone((target as { stepId: string }).stepId) ? 'Siguiente paso' : 'Continuar'}</button></div></div>;

  const total = target.n, prompt =
    x.game === 'construye' ? <><h2>Toca {chordName(x.chord)}</h2><p>{QUALITY(x.chord.q)}, {level === 'B' ? `en ${INVERSIONS[x.inv]}` : `con ${chordName({ ...x.chord, q: 'maj' })} abajo`}</p></>
      : x.game === 'cifrado' ? <><p>¿Qué acorde es?</p><h2 class="letter">{x.shown}</h2></>
      : x.game === 'eco' ? <><h2>Repite lo que oyes</h2><p>{heard.value ? <>Empieza en <b>{noteName(x.notes[0])}</b>. {a ? '' : `Llevas ${count.value} de ${x.notes.length}.`}</> : `Son ${x.notes.length} notas.`}</p></>
      : x.game === 'nombra' ? <h2>¿Qué acorde es?</h2>
        : x.game === 'oido' ? <h2>¿Cómo suena?</h2>
          : x.game === 'progresiones' ? <h2>¿Qué progresión es?</h2>
            : x.game === 'conduccion' ? <><h2>De {chordName(x.from.chord)} a {chordName(x.to)}</h2><p>Mueve cada dedo lo mínimo. En azul, dónde está tu mano.</p></>
              : <h2>Repite el ritmo</h2>;
  return <div class="game" data-game={game}>
    <div class="tally" aria-label={target.kind === 'round' ? `Pregunta ${Math.min(total, results.value.length + (a ? 0 : 1))} de ${total}` : `Racha: ${run.value} de ${total}`}>
      {Array.from({ length: total }, (_, i) => <i key={i} data-s={target.kind === 'round' ? (results.value[i] === undefined ? '' : results.value[i] ? 'ok' : 'bad') : i < run.value ? 'ok' : ''} />)}
      <span>{target.kind === 'round' ? `${Math.min(total, results.value.length + (a ? 0 : 1))} de ${total}` : `${run.value} de ${total} seguidos`}</span>
    </div>
    <div class="ask">{prompt}</div>
    {x.game === 'ritmo' ? <Rhythm key={x.key + results.value.length} q={x} done={!!a} onResult={r => settle(r.ok, rhythmText(r))} /> : <>
      {x.game !== 'construye' && 'options' in x && <div class="opts" data-n={x.options.length}>{x.options.map(o => <button key={o} disabled={!!a || ((x.game === 'oido' || x.game === 'progresiones') && !heard.value)} data-s={a ? (o === x.answer ? 'ok' : o === chosen.value ? 'bad' : '') : ''} onClick={() => choose(o)}>{o}</button>)}</div>}
      {(x.game === 'oido' || x.game === 'progresiones' || x.game === 'eco') && !heard.value
        ? <button class="btn sun" onClick={listen}><Icon n="play" s={18} /> Escuchar</button>
          : x.game !== 'progresiones' && x.game !== 'oido' && x.game !== 'eco' || a ? null : <button class="btn ghost" onClick={() => { count.value = 0; void listen() }}><Icon n="repetir" s={18} /> Otra vez</button>}
    </>}
    <div class="verdict" aria-live="polite" data-s={a ? (a.ok ? 'ok' : 'bad') : ''}>{a && <><b>{a.ok ? 'Bien.' : 'Casi.'}</b> {a.text}</>}</div>
    {x.game !== 'ritmo' && x.game !== 'progresiones' && <Stage marks={marks} range={x.game === 'conduccion' ? [48, 83] : [60, 88]} roll={false} onKey={pressKey} />}
    <div class="acts">
      {(x.game === 'construye' || x.game === 'conduccion') && !a && <><button class="btn ghost" onClick={() => { solve(); settle(false, x.game === 'construye' ? `${x.answer} son estas teclas.` : 'Este es el camino más corto.') }}>Ver solución</button><button class="btn sun" disabled={!sel.value.size} onClick={check}>Comprobar</button></>}
      {a && <>{!a.ok && (x.game === 'construye' || x.game === 'conduccion') && <button class="btn ghost" onClick={solve}>Ver solución</button>}
        {(x.game === 'oido' || x.game === 'progresiones' || x.game === 'eco') && <button class="btn ghost" onClick={listen}><Icon n="repetir" s={18} /> Oír otra vez</button>}
        <button class="btn sun" ref={e => { if (e && !e.dataset.f) { e.dataset.f = '1'; if (matchMedia('(hover:hover)').matches) e.focus({ preventScroll: true }) } }} onClick={next}>{target.kind === 'round' && results.value.length >= total ? 'Ver resultado' : 'Siguiente'}</button></>}
    </div>
  </div>;
}
const QUALITY = (q: string) => ({ maj: 'Mayor', min: 'Menor', dim: 'Disminuido', dom7: 'Séptima de dominante', maj7: 'Séptima mayor', m7: 'Menor con séptima', sus2: 'Suspendido de 2.ª', sus4: 'Suspendido de 4.ª' } as Record<string, string>)[q] || '';

function RoundEnd({ game, level, results, again }: { game: GameId; level: GameLevel; results: boolean[]; again: () => void }) {
  const ok = results.filter(Boolean).length, n = results.length;
  return <div class="game"><div class="result">
    <p class="huge">{ok} de {n}</p>
    <h2>{ok === n ? 'Ronda perfecta' : ok >= n * .7 ? 'Buena ronda' : 'Lo que ha fallado volverá pronto'}</h2>
    <p>{ok === n ? 'Lo que ya dominas saldrá cada vez menos, para dejar sitio a lo nuevo.' : 'La app recuerda lo que te cuesta y te lo pregunta antes.'}</p>
    <div class="row"><button class="btn sun" onClick={again}>Otra ronda</button><button class="btn ghost" onClick={() => go('entrenar')}>Elegir otro juego</button><button class="btn ghost" onClick={() => go('hoy')}>Volver a Hoy</button></div>
    <p class="mute">{GAME_TITLES[game]}, nivel {LEVEL_NAMES[level].toLowerCase()}</p>
  </div></div>;
}

/* ---------- ritmo ---------- */
function rhythmText(r: RhythmResult) {
  const lost = r.hits.filter(h => h.err == null).length;
  if (r.ok) return `Desvío medio: ${Math.round(r.mean)} milésimas de segundo.`;
  if (lost) return `Te ha${lost > 1 ? 'n' : ''} faltado ${lost} golpe${lost > 1 ? 's' : ''}.`;
  if (r.extra) return `Has dado ${r.extra} golpe${r.extra > 1 ? 's' : ''} de más.`;
  const w = r.hits.reduce((b, h) => (Math.abs(h.err!) > Math.abs(b.err!) ? h : b));
  return `El golpe del ${place(w.t)} ha caído ${w.err! < 0 ? 'pronto' : 'tarde'}.`;
}
const place = (t: number) => { const b = Math.floor(t) + 1, f = t % 1; return f === 0 ? `tiempo ${b}` : f === .5 ? `«${b} y»` : `tiempo ${b}, entre medias` };

function Rhythm({ q, done, onResult }: { q: RhythmQ; done: boolean; onResult: (r: RhythmResult) => void }) {
  const phase = useSignal<'idle' | 'listen' | 'ready' | 'tap'>('idle'), beat = useSignal(-1), res = useSignal<RhythmResult | null>(null), flash = useSignal(0);
  const taps = useRef<number[]>([]), start = useRef(0), raf = useRef(0), pad = useRef<HTMLButtonElement>(null);
  const spb = 60 / q.bpm;
  const go_ = async () => {
    if (phase.value !== 'idle') return;
    stopAll();
    if (!(await startAudio())) return;
    phase.value = 'listen';
    res.value = null; taps.current = [];
    const t0 = audioTime() + .25;
    // Dos compases de escucha y dos para tocar; el metrónomo no se calla nunca.
    for (let b = 0; b < 16; b++) click(t0 + b * spb, b % 4 === 0);
    for (const bar of [0, 1]) for (const h of q.hits) playDrum('snare', t0 + (bar * 4 + h / 4) * spb, 1);
    start.current = t0 + 12 * spb;
    const frame = () => {
      const g = (heardTime() - t0) / spb;
      beat.value = Math.floor(g);
      if (g >= 7.9 && g < 11.6) phase.value = 'ready'; else if (g >= 11.6) phase.value = 'tap';
      if (g >= 16.15) { phase.value = 'idle'; beat.value = -1; const r = checkRhythm(q.hits, taps.current, q.bpm); res.value = r; onResult(r); return }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
    pad.current?.focus({ preventScroll: true });
  };
  const tap = () => {
    if (phase.value === 'idle') { if (!done) void go_(); return }
    if (phase.value !== 'tap') return;
    const g = (audioTime() - start.current) / spb;
    if (g > -.45) { taps.current.push(g); flash.value++; playDrum('rim', audioTime(), 1) }
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat && !done) { e.preventDefault(); tap() } };
    window.addEventListener('keydown', f);
    return () => { window.removeEventListener('keydown', f) };
  }, [done]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const text = phase.value === 'listen' ? 'Escucha dos veces' : phase.value === 'ready' ? `Prepárate: ${beat.value - 7}` : phase.value === 'tap' ? 'Ahora tú' : done ? '' : 'Empezar';
  return <div class="rhythm">
    <div class="grid" aria-hidden="true">{[0, 1, 2, 3].map(b => <span key={b} data-on={phase.value !== 'idle' && beat.value % 4 === b} style={`left:${b * 25}%`}>{b + 1}</span>)}
      {q.hits.map((h, i) => { const e = res.value?.hits[i].err; return <i key={h} style={`left:${h * 6.25}%`} data-s={res.value ? (e == null ? 'bad' : Math.abs(e) < 75 ? 'ok' : 'meh') : ''} /> })}
      {res.value && taps.current.map((t, i) => <em key={i} style={`left:${Math.max(-2, Math.min(101, (t - res.value!.bias / 60000 * q.bpm) * 25))}%`} />)}
    </div>
    <button ref={pad} class="pad" data-p={phase.value} disabled={done} data-f={flash.value % 2} onPointerDown={e => { e.preventDefault(); tap() }} onKeyDown={e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); tap() } }}>
      <b>{text}</b><small>{phase.value === 'idle' && !done ? 'Escucharás el ritmo dos veces y después lo repites tú' : phase.value === 'tap' ? 'Golpea aquí o con la barra espaciadora' : ''}</small></button>
  </div>;
}
