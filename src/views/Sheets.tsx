/** Chuletas: cómo se toca cada progresión, de un vistazo. */
import { signal, useSignal, type Signal } from '@preact/signals';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { Player, stopAll } from '../audio/player';
import { lessonOf, sheetOfJam, SHEETS, wayName, type Lesson, type Sheet, type Way } from '../content/sheets';
import { handShape } from '../music/fingers';
import { LEFT, RIGHT } from '../music/patterns';
import { FILLS } from '../music/progressions';
import { buildSequence, hasFill, notesOf, type MusicConfig, type Note } from '../music/sequence';
import { chordName, inversionName, isBlack, mod, noteName, parseRoman, QUALITIES, range, romanText, tonic, toneName } from '../music/theory';
import { levelDone } from '../state/session';
import { setSettings, settings, state, update } from '../state/store';
import { Icon } from '../ui/icons';
import { go, previous } from '../ui/router';
import { Head } from './Library';
import { Missing } from './Step';

export const knows = (l: Lesson | null) => !l || (l.step ? !!state.value.done[l.step] : false) || levelDone(state.value, l.level);
/** «Ya lo sabes» o en qué lección se aprende. Nada se bloquea: solo se señala el camino. */
const Tag = ({ l }: { l: Lesson | null }) => (knows(l) ? <span class="know"><Icon n="check" s={14} /> {l ? 'Lo sabes' : 'Básico'}</span> : <a class="learn" href={'#' + l!.route} title={l!.title}>Se aprende en el nivel {l!.level}</a>);

/* ---------- pautado ---------- */
/** Un compás de las dos manos: arriba la derecha, abajo la izquierda, y el tiempo contado. */
function Bar({ cfg, chord, tail, player }: { cfg: MusicConfig; chord: number; tail?: boolean; player: Player | null }) {
  const { seq, notes } = useMemo(() => { const seq = buildSequence(cfg); return { seq, notes: notesOf(seq, cfg, 1) } }, [cfg]);
  const M = seq.meter, c = seq.chords[Math.min(chord, seq.chords.length - 1)], from = tail ? c.start + c.dur - M : c.start;
  const mine = notes.filter(n => (n.s > .1 || n.d < .2) && n.t >= from - 1e-6 && n.t < from + M - 1e-6), line = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!player || line.current == null) return;
    let raf = 0;
    const f = () => { const g = player.position(), b = g < 0 ? -1 : player.local(g).beat - from; if (line.current) { line.current.style.left = b * 100 / M + '%'; line.current.hidden = b < 0 || b >= M } raf = requestAnimationFrame(f) };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [player, from, M]);
  const fing = settings.value.fingers, half = mine.some(n => Math.abs(n.t % 1) > .1);
  const lane = (h: 'R' | 'L') => {
    const ns = mine.filter(n => n.h === h), rows = [...new Set(ns.map(n => n.m))].sort((a, b) => b - a);
    return <div class={'lane ' + h} style={`--r:${Math.max(1, rows.length)}`}>
      {ns.length ? ns.map((n: Note, i) => <i key={i} style={`left:${(n.t - from) * 100 / M}%;width:${Math.min(n.s, from + M - n.t) * 100 / M}%;top:calc(${rows.indexOf(n.m)} * var(--h))`}><b>{n.label}{fing && n.f && <sup>{n.f}</sup>}</b></i>) : <em>{h === 'R' ? 'La derecha descansa: improvisa si quieres' : 'La izquierda descansa'}</em>}</div>;
  };
  const say = (h: 'R' | 'L') => mine.filter(n => n.h === h).map(n => `${n.label}${n.f ? ` con el dedo ${n.f}` : ''} en ${+(n.t - from + 1).toFixed(2)}`).join(', ');
  return <div class="score" role="img" aria-label={`${c.name}. Derecha: ${say('R') || 'nada'}. Izquierda: ${say('L') || 'nada'}.`}>
    <div class="count" aria-hidden="true">{range(M).map(b => <span key={b}>{b + 1}{half && <small>y</small>}</span>)}</div>
    <div class="lanes" style={`--m:${M}`} aria-hidden="true">{lane('R')}{lane('L')}{player && <u ref={line} hidden />}</div>
  </div>;
}

/** Teclado pequeño con las teclas de un acorde. */
function Mini({ notes, bass }: { notes: number[]; bass: number }) {
  const lo = 60, whites = range(24).map(i => lo + i).filter(m => !isBlack(m)), w = 100 / whites.length;
  void bass;
  return <svg class="mini" viewBox="0 0 140 44" aria-hidden="true">
    {whites.map((m, i) => <rect key={m} x={i * w * 1.4 + .4} y="0" width={w * 1.4 - .8} height="44" rx="1.5" fill={notes.includes(m) ? '#ffc629' : '#fffdfb'} stroke="#3d0a1d" stroke-width=".8" />)}
    {range(24).map(i => lo + i).filter(isBlack).map(m => { const i = whites.filter(x => x < m).length; return <rect key={m} x={i * w * 1.4 - 3} y="0" width="6" height="27" rx="1" fill={notes.includes(m) ? '#ffc629' : '#22080f'} stroke="#22080f" stroke-width=".8" /> })}
    <circle cx={w * .7} cy="38" r="2" fill="#c8102e" />
  </svg>;
}

/** Columnas en papel: las menos posibles, para que los dibujos salgan grandes. */
const cols = (w: Way[]) => `--n:${w.length === 4 ? 2 : w.length > 6 ? 4 : 3}`;

/* ---------- la chuleta ---------- */
type Now = { id: string; player: Player } | null;
export function SheetView({ id }: { id: string }) {
  const jam = id.startsWith('jam-') ? state.value.jams.find(j => 'jam-' + j.id === id) : undefined;
  const sheet = useMemo(() => SHEETS.find(s => s.id === id) || (jam && sheetOfJam(jam)), [id]);
  if (id === 'general') return <General />;
  return sheet ? <SheetBody key={id} sheet={sheet} /> : <Missing />;
}
function SheetBody({ sheet }: { sheet: Sheet }) {
  const key = useSignal(sheet.base.key), sel = useSignal(0), slow = useSignal(1), full = useSignal(false);
  const now = useMemo(() => signal<Now>(null), []);
  useEffect(() => () => stopAll(), []);
  const base = useMemo<MusicConfig>(() => ({ ...sheet.base, key: key.value, lh: 'red', rh: 'redonda' }), [key.value]);
  const seq = useMemo(() => buildSequence(base), [base]), n = now.value, live = n?.player.active.value ? n : null;
  const cur = live && live.id !== 'plan' ? Math.max(0, live.player.chord.value) : sel.value;

  const start = (id2: string, cfg: MusicConfig) => {
    if (live?.id === id2) { live.player.stop(); return }
    const p = new Player(cfg);
    now.value = { id: id2, player: p };
    void p.play({ speed: slow.value, you: null });
  };
  const cfgOf = (w: Way): MusicConfig => ({ ...base, lh: w.lh || sheet.basics[sheet.basics.length - 1].lh!, rh: w.rh || (w.fill || w.color ? 'redonda' : sheet.basics[0].rh!), ...(w.fill ? { fills: [w.fill] } : {}), ...(w.color ? { color: w.color } : {}) });
  const card = (w: Way, id2: string) => <WayCard key={id2 + key.value} w={w} cfg={cfgOf(w)} chord={cur} on={live?.id === id2 ? live.player : null} onPlay={c => start(id2, c)} />;

  const known = sheet.plan.filter((p, i) => i === 0 || knows(lessonOf(p))), all = full.value || known.length === sheet.plan.length || known.length < 2;
  const plan = all ? sheet.plan : known, planCfg = useMemo<MusicConfig>(() => ({ ...base, arr: plan, end: sheet.end }), [base, plan.length]);
  const pi = live?.id === 'plan' ? live.player.seq.chords[Math.max(0, live.player.chord.value)].si : -1;
  // En papel, cada acorde sale una sola vez, con el orden escrito encima.
  const shape = seq.chords.map(c => c.name), forms = new Set(shape).size;
  let lap = 1;
  const min = seq.min, prev = /^(paso|pieza|patron)-/.test(previous.route) ? previous.route : '';
  return <article class="page wide sheet">
    <div class="row noprint">{prev && <a class="up" href={'#' + prev}><Icon n="back" s={18} /> Volver a lo que tocabas</a>}<a class="up" href="#chuletas">{!prev && <Icon n="back" s={18} />} Todas las chuletas</a></div>
    <header><h1>{sheet.title}</h1><p class="lead">{sheet.mood}</p>
      <p class="facts"><b>{toneName(seq.key)} {min ? 'menor' : 'mayor'}</b>, {seq.meter} tiempos, {sheet.base.bpm} ppm</p></header>
    <div class="tools noprint">
      <label class="pick"><span>Tonalidad</span><select value={key.value} onChange={e => { stopAll(); key.value = +e.currentTarget.value }}>{range(12).map(i => <option key={i} value={i} selected={i === key.value}>{toneName(tonic(i, min))} {min ? 'menor' : 'mayor'}</option>)}</select></label>
      <div class="pick"><span>Velocidad</span><div class="seg" role="group" aria-label="Velocidad">{([[.6, 'Lenta'], [.8, 'Media'], [1, 'Normal']] as const).map(([v, t]) => <button key={v} aria-pressed={slow.value === v} onClick={() => { slow.value = v; live?.player.setSpeed(v) }}>{t}</button>)}</div></div>
      <button class="btn alt" aria-pressed={settings.value.fingers} onClick={() => setSettings({ fingers: !settings.value.fingers })}><Icon n="mano" s={20} /> {settings.value.fingers ? 'Quitar los dedos' : 'Ver los dedos'}</button>
      {window.self === window.top && <button class="btn alt" onClick={() => window.print()}>Imprimir o guardar en PDF</button>}
    </div>

    <nav class="index noprint" aria-label="Partes de la chuleta">{[['acordes', 'Acordes'], ['basico', 'Básico'], ...(sheet.more.length ? [['otros', 'Otros']] : []), ['adornos', 'Adornos'], ['turnos', 'Turnarlos']].map(([k, t]) => <button key={k} onClick={() => document.getElementById('ch-' + k)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })}>{t}</button>)}</nav>

    <section id="ch-acordes"><h2>Los acordes</h2>
      {forms < seq.chords.length && <p class="order print">{range(Math.ceil(seq.chords.length / 4)).map(i => <span key={i}>{seq.chords.slice(i * 4, i * 4 + 4).map(c => c.name).join('  ')}</span>)}</p>}
      <p class="noprint mute">Pulsa uno para ver debajo cómo se toca cada patrón en ese acorde.</p>
      <ol class="acc" style={`--n:${forms > 4 ? 6 : 4}`}>{seq.chords.map((c, i) => <li key={i} data-rep={shape.indexOf(shape[i]) < i}><button aria-pressed={cur === i} onClick={() => { if (!live) sel.value = i }}>
        <b>{c.name}</b><small>{romanText(c.c.tok)}</small><Mini notes={c.rh} bass={c.B} />
        <span><i class="r" />{c.rh.map((m, j) => <span key={m} class="nf">{toneName(c.tn.find(t => t.pc === mod(m, 12))!)}{settings.value.fingers && <sup>{handShape(c.rh, 'R')?.[j]}</sup>} </span>)}</span><span><i class="l" />{noteName(c.B) === c.name ? c.name : toneName(c.tn.find(t => t.pc === mod(c.B, 12)) || tonic(c.B))}</span><small>{inversionName(c.rh, c.tn)}</small></button></li>)}</ol></section>

    <section id="ch-basico"><h2>Lo básico</h2><p>Con esto ya acompañas la canción entera.</p><div class="ways" style={cols(sheet.basics)}>{sheet.basics.map((w, i) => card(w, 'b' + i))}</div></section>
    {sheet.more.length > 0 && <section id="ch-otros"><h2>Otros patrones</h2><p>Los mismos acordes con otra energía. Cambia una sola mano cada vez.</p><div class="ways" style={cols(sheet.more)}>{sheet.more.map((w, i) => card(w, 'm' + i))}</div></section>}
    <section id="ch-adornos" class="back"><h2>Adornos</h2><p>Van encima de cualquier patrón. Con uno por vuelta sobra: si están en todas partes, dejan de oírse.</p><div class="ways" style={cols(sheet.extras)}>{sheet.extras.map((w, i) => card(w, 'e' + i))}</div></section>

    <section class="plan" id="ch-turnos"><h2>Cómo turnarlos</h2>
      <p>{all ? 'De menos a más y vuelta a la calma. Úsalo de guía y luego cambia el orden a tu gusto.' : `Este plan usa lo que ya sabes. La versión completa añade ${sheet.plan.length - known.length} ${sheet.plan.length - known.length === 1 ? 'parte' : 'partes'} que verás más adelante.`}</p>
      <div class="row noprint"><button class="btn" onClick={() => start('plan', planCfg)}><Icon n={live?.id === 'plan' ? 'stop' : 'play'} s={18} /> {live?.id === 'plan' ? 'Parar' : 'Escuchar entero'}</button>
        {(!all || full.value) && <button class="btn alt" onClick={() => { stopAll(); full.value = !full.value }}>{full.value ? 'Solo lo que sé' : 'Ver la versión completa'}</button>}</div>
      <ol>{plan.map((p, i) => { const a = lap, b = lap += p.n; return <li key={i} aria-current={pi === i}>
        <span class="laps">{p.n > 1 ? `Vueltas ${a} y ${b - 1}` : `Vuelta ${a}`}</span>
        <div><h3>{p.lab}</h3><p>{p.t}</p><p class="hands2"><span><i class="l" />{LEFT[p.lh].n}</span><span><i class="r" />{RIGHT[p.rh].n}</span>{(p.fl || []).map(f => <span key={f}>+ {FILLS[f]}</span>)}{p.co && <span>+ {p.co === 'pop' ? 'color pop' : p.co === 'amb' ? 'color ambiente' : 'séptimas'}</span>}</p>
          <Tag l={lessonOf(p)} /></div></li> })}</ol>
      <p>Para acabar, un {chordName(parseRoman(sheet.end, seq.key)!)} largo con pedal.</p>
      <h3>Tres reglas para que suene a música</h3>
      <ul class="items"><li><span><b>Una cosa cada vez.</b> Entre una parte y la siguiente, cambia la izquierda o la derecha, no las dos.</span></li><li><span><b>El adorno, al final.</b> El sitio natural es el último acorde de la vuelta, justo antes de volver a empezar.</span></li><li><span><b>Vuelve a lo sencillo.</b> Después de lo más lleno, una vuelta básica hace que lo siguiente crezca otra vez.</span></li></ul></section>
  </article>;
}

function WayCard({ w, cfg, chord, on, onPlay }: { w: Way; cfg: MusicConfig; chord: number; on: Player | null; onPlay: (c: MusicConfig) => void }) {
  const c = useMemo(() => cfg, []), l = lessonOf(w), seq = useMemo(() => buildSequence(c), []);
  // Un adorno solo aparece donde toca: se enseña en ese acorde, no en el elegido.
  const at = w.fill && !on ? seq.chords.findIndex((_, i) => hasFill(seq, i) && (w.fill !== 'crom' || seq.chords[i].B !== seq.chords[(i + 1) % seq.chords.length].B)) : chord, i = at < 0 ? seq.chords.length - 1 : at;
  return <div class="way" data-known={knows(l)} data-on={!!on}>
    <header><button class="play noprint" aria-label={on ? 'Parar' : `Escuchar: ${wayName(w)}`} data-on={!!on} onClick={() => onPlay(c)}><Icon n={on ? 'stop' : 'play'} s={18} /></button><div><h3>{wayName(w).replaceAll('–', '\u2060–\u2060')}</h3><Tag l={l} /></div></header>
    <Bar cfg={c} chord={i} tail={!!w.fill && !['grace', 'sus'].includes(w.fill)} player={on} />
    <p class="on">En {seq.chords[Math.min(i, seq.chords.length - 1)].name}{w.fill ? ', al final de la vuelta' : ''}</p>
    <p>{w.tip}</p>
    <button class="textb noprint" onClick={() => { update(() => ({ draft: c })); go('crear') }}>Practicarlo en el Jam</button>
  </div>;
}

export function SheetList() {
  const jams = state.value.jams;
  return <><Head on="chuletas" lead="Para tener en el atril: los acordes, los patrones, los adornos y cómo turnarlos. Una por progresión." />
    <div class="wrap"><ul class="cards sheets">
      <li><a href="#chuleta-general"><b>Acordes y tonalidades</b><span>Cómo se forma cada acorde, las inversiones y los siete acordes de cada tonalidad.</span><small>La de consulta rápida</small></a></li>
      {SHEETS.map(s => { const seq = buildSequence({ ...s.base, lh: 'red', rh: 'redonda' }), items = [...s.basics, ...s.more, ...s.extras], k = items.filter(w => knows(lessonOf(w))).length; return <li key={s.id}><a href={'#chuleta-' + s.id}>
        <b>{s.title}</b><span class="chs">{seq.chords.slice(0, 8).map(c => c.name).join('  ')}{seq.chords.length > 8 ? ' …' : ''}</span><span>{s.mood}</span>
        <span class="holes" aria-hidden="true">{items.map((w, i) => <i key={i} data-done={knows(lessonOf(w))} />)}</span><small>Sabes tocar {k} de {items.length} formas</small></a></li> })}</ul>
      {jams.length > 0 && <><h2>De tus jams</h2><ul class="rep">{jams.map(j => <li key={j.id}><a href={'#chuleta-jam-' + j.id}><b>{j.name}</b><span>Ver chuleta</span></a></li>)}</ul></>}
      <p class="mute">Guarda una jam en Crear y tendrá su propia chuleta.</p></div></>;
}

const DEG = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], DEGM = ['i', 'ii°', 'bIII', 'iv', 'V', 'bVI', 'bVII'];
function General() {
  const min = useSignal(false) as Signal<boolean>;
  // En pantalla se ve un modo; en papel salen los dos, uno al lado del otro.
  const family = (m: boolean) => <div class={m === min.value ? '' : 'print'}><h3 class="print">{m ? 'Menores' : 'Mayores'}</h3><div class="scroll"><table class="fam"><thead><tr>{(m ? DEGM : DEG).map(d => <th key={d}>{romanText(d)}</th>)}</tr></thead><tbody>{range(12).map(i => <tr key={i}>{(m ? DEGM : DEG).map(d => <td key={d}>{chordName(parseRoman(d, tonic(i * 7, m))!)}</td>)}</tr>)}</tbody></table></div>
    <p>Mayúscula es mayor; minúscula, menor. {m ? 'El V se toca mayor para que tire hacia casa.' : 'I, IV y V son mayores; ii, iii y vi, menores.'}</p></div>;
  const q: [string, string][] = [['maj', '4 + 3'], ['min', '3 + 4'], ['dim', '3 + 3'], ['aug', '4 + 4'], ['sus2', '2 + 5'], ['sus4', '5 + 2'], ['dom7', '4 + 3 + 3'], ['maj7', '4 + 3 + 4'], ['m7', '3 + 4 + 3']];
  return <article class="page wide sheet">
    <a class="up noprint" href="#chuletas"><Icon n="back" s={18} /> Todas las chuletas</a>
    <header><h1>Acordes y tonalidades</h1><p class="lead">Lo que siempre se olvida, en una hoja.</p></header>
    {window.self === window.top && <p class="noprint"><button class="btn alt" onClick={() => window.print()}>Imprimir o guardar en PDF</button></p>}
    <section><h2>Cómo se forma cada acorde</h2><p>Cuenta semitonos (teclas seguidas, blancas y negras) desde la nota de abajo.</p>
      <div class="scroll"><table><thead><tr><th>Tipo</th><th>Semitonos</th><th>Se escribe</th><th>Desde Do</th></tr></thead><tbody>{q.map(([k, s]) => <tr key={k}><td>{QUALITIES[k].n.charAt(0).toUpperCase() + QUALITIES[k].n.slice(1)}</td><td>{s}</td><td>Do{QUALITIES[k].s}</td><td>{QUALITIES[k].iv.map(v => k === 'aug' && v === 8 ? 'Sol♯' : k === 'dim' && v === 6 ? 'Sol♭' : noteName(60 + v)).join(' ')}</td></tr>)}</tbody></table></div></section>
    <section><h2>Las tres posiciones</h2><ul class="items"><li><span><b>Fundamental:</b> Do Mi Sol. La nota que da nombre, abajo. Dedos 1-3-5; con la izquierda, 5-3-1.</span></li><li><span><b>1.ª inversión:</b> Mi Sol Do. La de abajo sube una octava. Con la derecha, dedos 1-2-5.</span></li><li><span><b>2.ª inversión:</b> Sol Do Mi. Otra vez lo mismo. Dedos 1-3-5.</span></li></ul><p>Para enlazar acordes: deja quietas las notas que se repiten y mueve el resto a la tecla más cercana.</p></section>
    <section class="back"><h2>Los siete acordes de cada tonalidad</h2>
      <div class="seg noprint" role="group" aria-label="Modo" style="justify-self:start"><button aria-pressed={!min.value} onClick={() => { min.value = false }}>Mayores</button><button aria-pressed={min.value} onClick={() => { min.value = true }}>Menores</button></div>
      <div class="modes">{family(false)}{family(true)}</div></section>
  </article>;
}
