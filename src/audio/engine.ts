/** Sonido: contexto de audio, piano por muestras, piano eléctrico, batería y metrónomo. */
import { signal } from '@preact/signals';
import { range } from '../music/theory';

export type Instrument = 'grand' | 'felt' | 'electric';
export type LoadState = 'idle' | 'loading' | 'ready' | 'error';
export const pianoState = signal<LoadState>('idle');
export const pianoProgress = signal(0);

let ctx: AudioContext | null = null;
let master: GainNode, wet: GainNode, dry: GainNode, noise: AudioBuffer;
let instrument: Instrument = 'grand', volume = .85, reverb = .25;

const SAMPLE_NOTES = [33, ...range(20).map(i => 36 + i * 3), 96];
interface Sample { buf: AudioBuffer; at: number }
const samples = { s: new Map<number, Sample>(), f: new Map<number, Sample>() };
/** Con menos muestras que estas, las notas se estirarían demasiado: suena el eléctrico. */
const ENOUGH = 16;
let loading: Promise<void> | null = null;

export const audioTime = () => ctx?.currentTime ?? 0;
/** Instante que se está oyendo ahora mismo, descontando la latencia de salida. */
export const heardTime = () => (ctx ? ctx.currentTime - Math.min(.25, ctx.outputLatency || ctx.baseLatency || 0) : 0);

export function setSound(o: { instrument?: Instrument; volume?: number; reverb?: number }) {
  if (o.instrument) instrument = o.instrument;
  if (o.volume != null) volume = o.volume;
  if (o.reverb != null) reverb = o.reverb;
  if (ctx) {
    master.gain.setTargetAtTime(volume * volume * .98, ctx.currentTime, .03);
    wet.gain.setTargetAtTime(reverb, ctx.currentTime, .05);
  }
}

function room(c: BaseAudioContext, seconds: number): AudioBuffer {
  const n = Math.floor(c.sampleRate * seconds), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n, cut = .55 * (1 - x) + .06;
      low += cut * ((Math.random() * 2 - 1) - low);
      d[i] = low * Math.pow(1 - x, 2.6) * Math.min(1, i / (c.sampleRate * .008));
    }
  }
  return b;
}

function create(): AudioContext {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  // Que suene aunque el iPhone esté en silencio, como un vídeo o un reproductor.
  try { const n = navigator as unknown as { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = 'playback' } catch { /* sin soporte */ }
  const c = new AC({ latencyHint: 'interactive' });
  master = c.createGain();
  dry = c.createGain();
  wet = c.createGain();
  const conv = c.createConvolver(), comp = c.createDynamicsCompressor();
  conv.buffer = room(c, 2.4);
  comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = .006; comp.release.value = .22; comp.knee.value = 14;
  dry.connect(master); dry.connect(conv); conv.connect(wet); wet.connect(master);
  master.connect(comp); comp.connect(c.destination);
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return c;
}

/** Sube cada vez que el sonido se corta por algo de fuera (una llamada, otra app) y no se puede recuperar. */
export const audioLost = signal(0);
let stuck = false;
function watch(c: AudioContext) {
  c.onstatechange = () => {
    if (c !== ctx || c.state === 'running' || c.state === 'closed' || document.hidden) return;
    void c.resume().catch(() => { /* hará falta otro gesto */ });
    setTimeout(() => { if (c === ctx && c.state !== 'running' && !document.hidden) { stuck = true; audioLost.value++ } }, 1200);
  };
}
/** Hay que llamarla desde un gesto. Devuelve false si no hay audio web o el navegador no deja que suene. */
export async function startAudio(): Promise<boolean> {
  try {
    // En el iPhone, un audio interrumpido a veces no vuelve: se empieza con otro.
    if (ctx && stuck && ctx.state !== 'running') { const old = ctx; ctx = null; voices.clear(); percussion.clear(); void old.close().catch(() => { /* ya cerrado */ }) }
    stuck = false;
    if (!ctx) { ctx = create(); setSound({}); watch(ctx) }
    void loadPiano();
    const c = ctx;
    if (c.state !== 'running') await Promise.race([c.resume().catch(() => { /* sin permiso */ }), new Promise(r => setTimeout(r, 2000))]);
    if ((c.state as string) !== 'running') { stuck = true; audioLost.value++; return false }
    return true;
  } catch { return false }
}
export const audioRunning = () => ctx?.state === 'running';

/** Descarga y prepara el piano. No necesita gesto: puede hacerse mientras se lee la portada. */
export function loadPiano(): Promise<void> {
  if (loading) return loading;
  pianoState.value = 'loading';
  const Off = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const dec = new Off(2, 1, 44100);
  const order = [...SAMPLE_NOTES].sort((a, b) => Math.abs(a - 60) - Math.abs(b - 60));
  const jobs = [...order.map(m => ['s', m] as const), ...order.map(m => ['f', m] as const)].filter(([l, m]) => !samples[l].has(m));
  let done = 0, failed = 0;
  const one = async ([layer, m]: readonly ['s' | 'f', number]) => {
    try {
      const r = await fetch(`audio/${layer}${m}.mp3`);
      if (!r.ok) throw new Error(String(r.status));
      const buf = await dec.decodeAudioData(await r.arrayBuffer()), d = buf.getChannelData(0);
      let i = 0;
      while (i < d.length && Math.abs(d[i]) < .02) i++;
      samples[layer].set(m, { buf, at: Math.max(0, i / buf.sampleRate - .002) });
    } catch { failed++ }
    pianoProgress.value = ++done / jobs.length;
    if (samples.s.size === SAMPLE_NOTES.length) pianoState.value = 'ready';
  };
  loading = (async () => {
    const queue = jobs.slice();
    await Promise.all(range(6).map(async () => { for (let j = queue.shift(); j; j = queue.shift()) await one(j) }));
    if (failed) { loading = null; pianoState.value = samples.s.size < ENOUGH ? 'error' : 'ready' }
    else pianoState.value = 'ready';
  })();
  return loading;
}
/** Espera a que el piano esté listo, pero nunca más de `ms`: después suena el eléctrico. */
export async function pianoReady(ms = 6000) {
  if (pianoState.value === 'ready' || instrument === 'electric') return;
  await Promise.race([loadPiano(), new Promise(r => setTimeout(r, ms))]);
}

/* ---------- voces ---------- */
interface Voice { stop: (t: number, release?: number) => void; end: number }
const voices = new Set<Voice>();
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function keep(v: Voice) {
  voices.add(v);
  if (voices.size > 120) { const now = ctx!.currentTime; for (const x of voices) if (x.end < now || voices.size > 120) { if (x.end >= now) x.stop(now, .05); voices.delete(x) } }
  return v;
}

function sampled(m: number, t: number, d: number, v: number, felt: boolean, trim: number): Voice | null {
  const strong = !felt && v > .6 && samples.f.size === SAMPLE_NOTES.length, bank = strong ? samples.f : samples.s;
  let near = -1, dist = 99;
  for (const k of bank.keys()) if (Math.abs(k - m) < dist) { dist = Math.abs(k - m); near = k }
  if (near < 0 || dist > 9 || pianoState.peek() === 'error') return null;
  const c = ctx!, { buf, at } = bank.get(near)!, src = c.createBufferSource(), g = c.createGain(), lp = c.createBiquadFilter();
  src.buffer = buf;
  src.playbackRate.value = Math.pow(2, (m - near) / 12);
  lp.type = 'lowpass';
  lp.frequency.value = felt ? 700 + v * 1900 + Math.max(0, m - 60) * 22 : 2200 + v * v * 15000;
  lp.Q.value = .3;
  // Los agudos de un piano real suenan más débiles y cortos que los graves.
  const register = m > 72 ? 1 - (m - 72) * .011 : m < 48 ? .92 : 1;
  const peak = Math.pow(v, 1.5) * .62 * register * (felt ? 1.12 : 1) * trim;
  g.gain.setValueAtTime(felt ? 0 : peak, t);
  if (felt) g.gain.linearRampToValueAtTime(peak, t + .014);
  const rel = m > 88 ? .8 : .16 + (72 - Math.min(72, m)) * .004;
  g.gain.setTargetAtTime(0, t + d, rel);
  src.connect(lp); lp.connect(g); g.connect(dry);
  src.start(t, at);
  const end = t + d + rel * 6;
  src.stop(end);
  src.onended = () => g.disconnect();
  return keep({ end, stop: (at2, r = .06) => { g.gain.cancelScheduledValues(at2); g.gain.setTargetAtTime(0, at2, r); try { src.stop(at2 + r * 6) } catch { /* ya parada */ } } });
}

function electric(m: number, t: number, d: number, v: number, trim: number): Voice {
  const c = ctx!, f = hz(m), out = c.createGain(), nodes: OscillatorNode[] = [];
  const level = Math.pow(v, 1.4) * .17 * trim * (m > 72 ? 1 - (m - 72) * .012 : 1), life = Math.max(.6, 3.2 - (m - 48) * .035);
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(level, t + .004);
  out.gain.setTargetAtTime(level * .12, t + .01, life);
  out.gain.setTargetAtTime(0, t + d, .11);
  const pair = (ratio: number, index: number, decay: number, amount: number) => {
    const car = c.createOscillator(), mo = c.createOscillator(), mg = c.createGain(), cg = c.createGain();
    car.frequency.value = f; mo.frequency.value = f * ratio;
    mg.gain.setValueAtTime(f * index * (.3 + v), t);
    mg.gain.setTargetAtTime(f * index * .04, t, decay);
    cg.gain.value = amount;
    mo.connect(mg); mg.connect(car.frequency); car.connect(cg); cg.connect(out);
    nodes.push(car, mo);
  };
  pair(1, 1.1, .5, .8);
  pair(14, .11, .05, .28);
  out.connect(dry);
  const end = t + d + .8;
  nodes.forEach(n => { n.start(t); n.stop(end) });
  nodes[0].onended = () => out.disconnect();
  return keep({ end, stop: (at, r = .05) => { out.gain.cancelScheduledValues(at); out.gain.setTargetAtTime(0, at, r); nodes.forEach(n => { try { n.stop(at + r * 6) } catch { /* ya parada */ } }) } });
}

/** Toca una nota MIDI `m` en el instante `t` del reloj de audio. `trim` sube o baja el volumen sin cambiar el timbre. */
export function playNote(m: number, t: number, d: number, v = .7, trim = 1): Voice | null {
  if (!ctx) return null;
  t = Math.max(t, ctx.currentTime);
  v = Math.max(.05, Math.min(1, v));
  return (instrument !== 'electric' && sampled(m, t, d, v, instrument === 'felt', trim)) || electric(m, t, d, v, trim);
}
export function silence(release = .05) {
  if (!ctx) return;
  const t = ctx.currentTime;
  voices.forEach(v => v.stop(t, release));
  voices.clear();
  percussion.forEach(n => { try { n.stop() } catch { /* ya parada */ } });
  percussion.clear();
}

/* ---------- percusión ---------- */
const percussion = new Set<AudioScheduledSourceNode>();
function hit(t: number, dur: number, build: (g: GainNode) => AudioScheduledSourceNode, level: number, attack = .001) {
  const c = ctx!, g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  const s = build(g);
  g.connect(dry);
  s.start(t); s.stop(t + dur + .02);
  percussion.add(s);
  s.onended = () => { percussion.delete(s); g.disconnect() };
}
function noiseInto(g: GainNode, type: BiquadFilterType, freq: number, q = .7) {
  const c = ctx!, s = c.createBufferSource(), f = c.createBiquadFilter();
  s.buffer = noise; s.loop = true; s.loopStart = Math.random() * .5; f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f); f.connect(g);
  return s;
}
export type DrumSound = 'kick' | 'snare' | 'brush' | 'rim' | 'hat' | 'shaker' | 'clap';
export function playDrum(s: DrumSound, t: number, v: number) {
  if (!ctx) return;
  const c = ctx;
  t = Math.max(t, c.currentTime);
  if (s === 'kick') hit(t, .26, g => { const o = c.createOscillator(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(46, t + .09); o.connect(g); return o }, v * .5);
  else if (s === 'snare') {
    hit(t, .16, g => noiseInto(g, 'bandpass', 2100, .5), v * .26);
    hit(t, .09, g => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(150, t + .07); o.connect(g); return o }, v * .16);
  }
  else if (s === 'brush') hit(t, .2, g => noiseInto(g, 'bandpass', 3200, .35), v * .1, .02);
  else if (s === 'rim') hit(t, .035, g => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 1700; o.connect(g); return o }, v * .14);
  else if (s === 'hat') hit(t, .045, g => noiseInto(g, 'highpass', 8200), v * .085);
  else if (s === 'shaker') hit(t, .07, g => noiseInto(g, 'bandpass', 6400, 1.1), v * .07, .018);
  else for (const k of [0, .011, .021]) hit(t + k, .09, g => noiseInto(g, 'bandpass', 1500, .9), v * .13);
}
export function click(t: number, strong: boolean) {
  if (!ctx) return;
  const c = ctx;
  hit(Math.max(t, c.currentTime), .05, g => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = strong ? 1568 : 1046; o.connect(g); return o }, strong ? .3 : .18);
}

/* ---------- pantalla encendida ---------- */
let lock: WakeLockSentinel | null = null, wantLock = false;
export async function keepAwake(on: boolean) {
  wantLock = on;
  try {
    if (!on) { await lock?.release(); lock = null; return }
    if (lock || !navigator.wakeLock || document.visibilityState !== 'visible') return;
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null });
    if (!wantLock) { await lock?.release(); lock = null }
  } catch { /* sin permiso o sin soporte: no pasa nada */ }
}
