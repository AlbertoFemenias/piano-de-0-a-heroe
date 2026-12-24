/** Jam: estilos que suenan solos explicando qué hace cada mano, y un taller para crear los propios. */
import { effect, signal, useSignal } from '@preact/signals';
import { useEffect, useMemo } from 'preact/hooks';
import { GROOVES } from '../audio/drums';
import { Player, stopAll, type You } from '../audio/player';
import { STYLES } from '../content';
import { LEFT, RIGHT } from '../music/patterns';
import { COLORS, FILLS, PROGRESSIONS } from '../music/progressions';
import { isMinor, keyRange, tokensOf, type Fill, type MusicConfig } from '../music/sequence';
import { chordName, parseRoman, romanText, tonic, toneName } from '../music/theory';
import { markSession, settings, state, today, update } from '../state/store';
import { Icon } from '../ui/icons';
import { go } from '../ui/router';
import { Stage } from '../ui/Stage';
import { toast } from '../ui/toast';
import { ChordStrip, Hands, PlayButton, Speed, Toggles } from '../ui/Transport';

const Tabs = ({ on }: { on: 'jam' | 'crear' }) => <nav class="tabs" aria-label="Jam"><a href="#jam" aria-current={on === 'jam' ? 'page' : undefined}>Escuchar y acompañar</a><a href="#crear" aria-current={on === 'crear' ? 'page' : undefined}>Crear</a></nav>;
const keyName = (c: MusicConfig) => `${toneName(tonic(c.key, isMinor(c)))} ${isMinor(c) ? 'menor' : 'mayor'}`;

const styleIx = signal(0), stay = signal(false);
/** Lo que eliges se queda al pasar de un estilo a otro. */
let keep: { you: You; drums: boolean; metro: boolean; speed: number } = { you: null, drums: true, metro: false, speed: 1 };
function jamPlayer(cfg: MusicConfig) { const p = new Player({ voic: 'smooth', ...cfg }); p.you.value = keep.you; p.drums.value = keep.drums; p.metro.value = keep.metro; p.speed.value = keep.speed; return p }
export function Jam() {
  const st = STYLES[styleIx.value], player = useMemo(() => jamPlayer(st.music), [st]);
  const range = useMemo(() => keyRange(innerWidth < 700 ? player.notes(0) : [{ m: 36 }, { m: 83 }, ...player.notes(0)]), [player]);
  const start = (p: Player) => {
    markSession('free');
    void p.play({ background: true, onEnd: () => { if (!stay.value) styleIx.value = (styleIx.value + 1) % STYLES.length; pending.value++ } });
  };
  const pending = useSignal(0);
  useEffect(() => effect(() => { keep = { you: player.you.value, drums: player.drums.value, metro: player.metro.value, speed: player.speed.value } }), [player]);
  useEffect(() => { if (pending.value) { const t = setTimeout(() => start(player), 1200); return () => clearTimeout(t) } return undefined }, [pending.value]);
  useEffect(() => () => stopAll(), []);
  const pickStyle = (i: number) => { const was = player.active.value; stopAll(); styleIx.value = i; if (was) pending.value++ };
  const c = player.seq.chords[Math.max(0, player.chord.value)], sec = st.music.arr![Math.min(c.si, st.music.arr!.length - 1)], end = c.k < 0;
  return <div class="jam">
    <div class="wrap head"><h1>Jam</h1><Tabs on="jam" />
      <p class="lead">Déjala sonando de fondo o toca encima: elige en «Yo toco» la mano que quieres hacer tú.</p></div>
    <div class="shelf" role="group" aria-label="Estilos">{STYLES.map((x, i) => <button key={x.id} aria-pressed={i === styleIx.value} onClick={() => pickStyle(i)}><b>{x.name}</b><span>{x.desc}</span></button>)}</div>
    <div class="field">
      <div class="perf">
        <ChordStrip player={player} romans />
        <Stage player={player} range={range} romans scale={player.you.value && player.you.value !== 'L' ? { root: player.seq.key.pc, iv: player.seq.scale } : null} />
        <div class="transport"><PlayButton player={player} onPlay={() => start(player)} big /><Hands player={player} /><Speed player={player} />
          <Toggles player={player} guide={false} /><button class="ic" aria-label="Siguiente estilo" title="Siguiente estilo" onClick={() => pickStyle((styleIx.value + 1) % STYLES.length)}><Icon n="saltar" /></button></div>
      </div>
    </div>
    <div class="wrap two">
      <section aria-live="polite"><h2>{end ? 'Final' : `Parte ${sec.lab}`}</h2><p class="big">{end ? 'El acorde de casa, largo, para cerrar.' : sec.t}</p>
        <dl><dt>Izquierda</dt><dd>{LEFT[c.lh].n}</dd><dt>Derecha</dt><dd>{RIGHT[c.rhp].n}</dd><dt>Adornos</dt><dd>{c.fills.length ? c.fills.map(f => FILLS[f]).join(', ') : 'ninguno'}</dd><dt>Tonalidad</dt><dd>{keyName(st.music)}</dd></dl>
        <button class="btn alt" onClick={() => { const { arr, end: _e, ...b } = st.music; void arr; update(() => ({ draft: { ...b, voic: 'smooth', lh: end ? 'red' : sec.lh, rh: end ? 'redonda' : sec.rh, fills: end ? [] : sec.fl || [], every: sec.ev, color: sec.co || b.color } })); go('crear') }}>Llevar esta parte a Crear</button></section>
      <section><h2>Las partes de {st.name}</h2><ol class="parts">{st.music.arr!.map((x, i) => <li key={i} aria-current={!end && c.si === i && player.active.value}><b>{x.lab}</b> {x.t}</li>)}</ol>
        <label class="check"><input type="checkbox" checked={stay.value} onChange={e => { stay.value = e.currentTarget.checked }} /> Repetir este estilo al terminar</label></section>
    </div>
  </div>;
}

/* ---------- taller ---------- */
const MAJ = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], MIN = ['i', 'ii°', 'bIII', 'iv', 'V', 'bVI', 'bVII'];
const BMAJ = ['iv', 'bVII', 'bVI', 'III7', 'II7', 'V7'], BMIN = ['I', 'IV', 'v', 'bII', 'V7'];
const DEFAULT: MusicConfig = { custom: 'I V vi IV', key: 0, lh: 'balada', rh: 'redonda', bpm: 76, color: 'tri', voic: 'smooth', drums: 'balada' };
const HIDE = new Set(['endL', 'endR', 'tres0', 'mix6', 'none', 'improsi', 'improt', 'una', 'responde', 'pregunta', 'imp3', 'acomp', 'adorna', 'adorna2', 'respiralib', 'posturas', 'vecinolib', 'fraseA', 'fraseB', 'fraseV']);
const SIX = new Set(['r5', 'tres', 'q5', 'ter', 'imp5', 'uno', 'quinta', 'red', 'pedal', 'pulso', 'redonda', 'none', 'ripLb', 'ripRb']), THREE = new Set(['valsL', 'valsR', 'uno', 'quinta', 'red', 'redonda', 'pulso', 'pedal']);
const allowed = (id: string, m: number) => !HIDE.has(id) && (m === 6 ? SIX.has(id) : m === 3 ? THREE.has(id) : !['r5', 'tres', 'q5', 'ter', 'imp5', 'valsL', 'valsR'].includes(id));

const Pick = ({ label, value, opts, on }: { label: string; value: string; opts: [string, string][]; on: (v: string) => void }) =>
    <label class="pick"><span>{label}</span><select value={value} onChange={e => on(e.currentTarget.value)}>{opts.map(([v, n]) => <option key={v} value={v} selected={v === value}>{n}</option>)}</select></label>;

export function Create() {
  const cfg: MusicConfig = state.value.draft || DEFAULT, M = cfg.meter || 4, min = isMinor(cfg), toks = tokensOf(cfg), T = tonic(cfg.key, min);
  const player = useMemo(() => { const p = new Player(cfg); p.drums.value = !!cfg.drums; return p }, []), name = useSignal(''), naming = useSignal(false), openId = useSignal<string | null>(null);
  const range = useMemo(() => keyRange(innerWidth < 700 ? player.notes(0) : [{ m: 38 }, { m: 81 }, ...player.notes(0)]), [player.seq]);
  useEffect(() => () => stopAll(), []);
  const play = () => void player.play({ background: true, drums: player.drums.value ? 'x' : '', guide: settings.value.guide });
  const set = (p: Partial<MusicConfig>) => {
    const c = { ...cfg, ...p }, was = player.active.value, you = player.you.value;
    update(() => ({ draft: c }));
    player.load(c); player.you.value = you;
    if (was) play();
  };
  const own = (list: string[]) => set({ prog: undefined, min, custom: list.join(' ') });
  const nameOf = (t: string) => chordName(parseRoman(t, T)!);
  const save = (e: Event) => {
    e.preventDefault();
    const n = name.value.trim() || `Jam en ${keyName(cfg)}`, id = Date.now().toString(36);
    update(s => ({ jams: [{ id, name: n, cfg, at: today() }, ...s.jams] }));
    openId.value = id; naming.value = false; name.value = '';
    toast(`«${n}» guardada.`);
  };
  const jams = state.value.jams;
  return <div class="jam">
    <div class="wrap head"><h1>Jam</h1><Tabs on="crear" /></div>
    <section class="wrap maker">
      <div class="row"><h2>Tus acordes</h2><PlayButton player={player} onPlay={play} /></div>
      <ol class="toks">{toks.map((t, i) => <li key={i} aria-current={player.chord.value % Math.max(1, toks.length) === i && player.active.value}><b>{nameOf(t)}</b><small>{romanText(t)}</small>{toks.length > 1 && <button aria-label={`Quitar ${nameOf(t)}`} onClick={() => own(toks.filter((_, j) => j !== i))}><Icon n="close" s={14} /></button>}</li>)}</ol>
      <div class="add"><span>Añadir</span>{(min ? MIN : MAJ).map(t => <button key={t} disabled={toks.length >= 16} onClick={() => own([...toks, t])}>{nameOf(t)}<small>{romanText(t)}</small></button>)}
        <span>Prestados</span>{(min ? BMIN : BMAJ).map(t => <button key={t} class="bor" disabled={toks.length >= 16} onClick={() => own([...toks, t])}>{nameOf(t)}<small>{romanText(t)}</small></button>)}</div>
      <div class="picks">
        <Pick label="O parte de una famosa" value={cfg.custom ? '' : cfg.prog || ''} opts={[['', 'La mía'], ...PROGRESSIONS.map((p): [string, string] => [p.id, p.n])]} on={v => { if (!v) own(toks); else { const p = PROGRESSIONS.find(x => x.id === v)!; set({ prog: v, custom: undefined, min: undefined, key: p.k, bpm: p.bpm, meter: undefined, lh: p.lh, rh: p.rh, ...(cfg.drums && GROOVES[cfg.drums]?.meter !== 4 ? { drums: DEFAULT.drums } : {}), swing: v === 'blues' || v === 'jazz' ? .33 : 0 }) } }} />
        <Pick label="Tonalidad" value={String(cfg.key)} opts={Array.from({ length: 12 }, (_, i): [string, string] => [String(i), toneName(tonic(i, min))])} on={v => set({ key: +v })} />
        <Pick label="Modo" value={min ? '1' : '0'} opts={[['0', 'Mayor'], ['1', 'Menor']]} on={v => { if ((v === '1') !== min) set({ prog: undefined, min: v === '1', custom: v === '1' ? 'i bVI bIII bVII' : 'I V vi IV' }) }} />
        <Pick label="Compás" value={String(M)} opts={[['4', '4 tiempos'], ['3', '3 tiempos'], ['6', '6 tiempos']]} on={v => { const m = +v; const p = m === 3 ? { lh: 'valsL', rh: 'valsR', drums: 'vals' } : m === 6 ? { lh: 'r5', rh: 'tres', drums: 'seis' } : { lh: 'balada', rh: 'redonda', drums: 'balada' }; set({ meter: m, ...p, swing: 0, ...(cfg.prog ? { prog: undefined, min, custom: toks.join(' ') } : {}) }) }} />
      </div>
    </section>
    <div class="field"><div class="perf">
      <ChordStrip player={player} romans />
      <Stage player={player} range={range} romans scale={player.you.value && player.you.value !== 'L' ? { root: player.seq.key.pc, iv: player.seq.scale } : null} />
      <div class="transport"><PlayButton player={player} onPlay={play} big /><Hands player={player} /><Speed player={player} /><Toggles player={player} /></div>
    </div></div>
    <section class="wrap maker">
      <h2>Cómo se toca</h2>
      <div class="picks">
        <Pick label="Izquierda" value={cfg.lh} opts={Object.entries(LEFT).filter(([k]) => k === cfg.lh || allowed(k, M)).map(([k, v]) => [k, v.n])} on={v => set({ lh: v })} />
        <Pick label="Derecha" value={cfg.rh} opts={[...Object.entries(RIGHT).filter(([k]) => k === cfg.rh || allowed(k, M)).map(([k, v]): [string, string] => [k, v.n]), ...(cfg.rh === 'none' ? [] : [['none', 'Nada (la tocas tú)'] as [string, string]])]} on={v => set({ rh: v })} />
        <Pick label="Color de los acordes" value={cfg.color || 'tri'} opts={Object.entries(COLORS).map(([k, v]) => [k, v.charAt(0).toUpperCase() + v.slice(1)])} on={v => set({ color: v as MusicConfig['color'] })} />
        <Pick label="Batería" value={cfg.drums || ''} opts={[['', 'Sin batería'], ...Object.entries(GROOVES).filter(([, g]) => g.meter === M).map(([k, g]): [string, string] => [k, g.n])]} on={v => { player.drums.value = !!v; set({ drums: v }) }} />
        <Pick label="Balanceo" value={String(cfg.swing || 0)} opts={[['0', 'Recto'], ['0.18', 'Un poco'], ['0.33', 'Swing'], ...(![0, .18, .33].includes(cfg.swing || 0) ? [[String(cfg.swing), 'Suave'] as [string, string]] : [])]} on={v => set({ swing: +v })} />
        <label class="pick"><span>Tempo: {cfg.bpm} ppm</span><input type="range" min="50" max="160" step="2" value={cfg.bpm} onChange={e => set({ bpm: +e.currentTarget.value })} /></label>
      </div>
      <h3>Adornos al final de cada vuelta</h3>
      <div class="chips">{(Object.entries(FILLS) as [Fill, string][]).map(([k, n]) => { const f = cfg.fills || [], on = f.includes(k); return <button key={k} aria-pressed={on} onClick={() => set({ fills: on ? f.filter(x => x !== k) : [...f, k] })}>{n.charAt(0).toUpperCase() + n.slice(1)}</button> })}
        <button aria-pressed={!!cfg.every} disabled={!cfg.fills?.length} onClick={() => set({ every: !cfg.every })}>En todos los acordes</button></div>
      <div class="row">{naming.value ? <form class="save" onSubmit={save}><label for="jamname">Nombre</label><input id="jamname" autofocus maxLength={40} value={name.value} placeholder={`Jam en ${keyName(cfg)}`} onInput={e => { name.value = e.currentTarget.value }} /><button class="btn">Guardar</button><button type="button" class="btn alt" onClick={() => { naming.value = false }}>Cancelar</button></form>
        : <button class="btn" onClick={() => { naming.value = true }}><Icon n="guardar" s={18} /> Guardar esta jam</button>}</div>
    </section>
    <section class="wrap"><h2>Guardadas</h2>
      {jams.length ? <ul class="rep">{jams.map(j => <li key={j.id}><button aria-current={openId.value === j.id} onClick={() => { openId.value = j.id; set({ prog: undefined, custom: undefined, min: undefined, meter: undefined, fills: [], every: false, swing: 0, drums: '', color: 'tri', ...j.cfg }); window.scrollTo({ top: 0 }); toast(`«${j.name}» abierta.`) }}><Icon n="play" s={18} /><b>{j.name}</b><span>{keyName(j.cfg)}, {j.cfg.bpm} ppm</span></button>
        <button class="ic" aria-label={`Borrar ${j.name}`} onClick={() => { const before = state.value.jams; update(s => ({ jams: s.jams.filter(x => x.id !== j.id) })); toast(`«${j.name}» borrada.`, () => update(() => ({ jams: before }))) }}><Icon n="borrar" s={20} /></button></li>)}</ul>
        : <p>Cuando algo te suene bien, guárdalo: aparecerá aquí.</p>}</section>
  </div>;
}
