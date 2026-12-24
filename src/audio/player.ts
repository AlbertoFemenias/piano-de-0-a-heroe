/** Reproductor: programa notas, batería y metrónomo con antelación y dice en qué pulso va la música. */
import { computed, signal } from '@preact/signals';
import { buildSequence, notesOf, swingTime, type MusicConfig, type Note, type Sequence } from '../music/sequence';
import { audioLost, click, heardTime, audioTime, keepAwake, pianoReady, playDrum, playNote, silence, startAudio } from './engine';
import { grooveHits, type DrumHit } from './drums';

export type You = 'L' | 'R' | 'both' | null;
export interface PlayOptions {
  you?: You; speed?: number; metro?: boolean; countIn?: boolean; loop?: boolean; guide?: boolean;
  drums?: string; background?: boolean; onEnd?: () => void;
}
export type Status = 'stopped' | 'preparing' | 'counting' | 'playing';

/** Iguala a medias el volumen entre piezas: un boogie lleno de notas suena mucho más fuerte que tres notas sueltas. */
export function trimOf(notes: Note[], seconds: number, spb: number): number {
  const energy = notes.reduce((a, n) => a + n.v ** 3 * Math.min(1.2, n.d * spb), 0) / Math.max(1, seconds);
  return energy ? Math.max(.62, Math.min(1.5, Math.pow(.5 / energy, .4))) : 1;
}
/** Solo suena un reproductor a la vez. */
export const current = signal<Player | null>(null);
export const stopAll = () => { current.value?.stop(); silence() };

export class Player {
  readonly status = signal<Status>('stopped');
  readonly active = computed(() => this.status.value !== 'stopped');
  readonly speed = signal(1);
  readonly you = signal<You>(null);
  readonly metro = signal(false);
  readonly guide = signal(false);
  readonly drums = signal(false);
  /** Vueltas completas desde que empezó. */
  readonly laps = signal(0);
  /** Tempo de la última vuelta entera que ha tocado la persona (con una mano suya y sin bucle), en ppm. 0 si aún no se ha completado ninguna. */
  readonly lapBpm = signal(0);
  /** Sube un poco la velocidad cada dos vueltas hasta la original. */
  readonly climb = signal(false);
  /** Por turnos: la primera vuelta es de la derecha, la segunda de la izquierda y las demás de las dos. */
  readonly relay = signal(false);
  /** Índice del acorde que suena. */
  readonly chord = signal(-1);
  readonly region = signal<[number, number] | null>(null);
  cfg!: MusicConfig;
  seq!: Sequence;

  private passes = new Map<number, Note[]>();
  private groove: DrumHit[] = [];
  private seed = 1;
  private trim = 1;
  private t0 = 0; private b0 = 0; private cursor = 0; private timer = 0; private raf = 0;
  private opt: PlayOptions = {};
  private pausedAt = 0;
  private token = 0;

  constructor(cfg: MusicConfig) { this.load(cfg) }

  load(cfg: MusicConfig) {
    this.cfg = cfg;
    this.seq = buildSequence(cfg);
    this.passes.clear();
    this.trim = trimOf(notesOf(this.seq, cfg, 1), this.seq.length * 60 / cfg.bpm, 60 / cfg.bpm);
    this.region.value = null;
    this.groove = grooveHits(cfg.drums, this.seq.meter);
    if (!this.active.value) { this.pausedAt = 0; this.chord.value = -1 }
  }
  get hasDrums() { return this.groove.length > 0 }
  /** Tramo que se repite, en pulsos: [desde, hasta). */
  get span(): [number, number] {
    const r = this.region.value;
    if (!r) return [0, this.seq.length];
    const c = this.seq.chords;
    return [c[r[0]].start, c[r[1]].start + c[r[1]].dur];
  }
  notes(pass: number): Note[] {
    let n = this.passes.get(pass);
    if (!n) {
      if (this.passes.size > 6) this.passes.clear();
      n = notesOf(this.seq, this.cfg, this.seed * 97 + pass);
      this.passes.set(pass, n);
    }
    return n;
  }
  get bpm() { return Math.round(this.cfg.bpm * this.speed.value) }
  private lapStart = 0;
  private lapDone() { if (!this.region.value && this.you.value && (!this.relay.value || this.you.value === 'both')) this.lapBpm.value = this.lapStart ? Math.min(this.lapStart, this.bpm) : this.bpm; this.lapStart = this.bpm }
  /** La mano que toca la persona en una vuelta. */
  handAt(pass: number): You { return this.relay.value && !this.region.value ? (pass <= 0 ? 'R' : pass === 1 ? 'L' : 'both') : this.you.value }
  private get spb() { return 60 / (this.cfg.bpm * this.speed.value) }
  /** Pulso absoluto que se oye ahora. Negativo durante la cuenta de entrada. */
  position(): number {
    if (this.status.value === 'stopped' || this.status.value === 'preparing') return this.pausedAt;
    return this.b0 + (heardTime() - this.t0) / this.spb;
  }
  /** Convierte un pulso absoluto en vuelta y pulso dentro de la secuencia. */
  local(g: number): { pass: number; beat: number } {
    const [a, b] = this.span, L = b - a, pass = Math.max(0, Math.floor(g / L));
    return { pass, beat: a + (g - pass * L) };
  }

  async play(o: PlayOptions = {}) {
    stopAll();
    const token = ++this.token;
    this.opt = o;
    this.status.value = 'preparing';
    current.value = this;
    if (o.you !== undefined) this.you.value = o.you;
    if (o.speed) this.speed.value = o.speed;
    if (o.metro !== undefined) this.metro.value = o.metro;
    if (o.guide !== undefined) this.guide.value = o.guide;
    if (o.drums !== undefined) this.drums.value = !!o.drums;
    if (!(await startAudio())) { this.stop(); return }
    await pianoReady();
    if (token !== this.token) return;
    this.seed++;
    this.passes.clear();
    this.laps.value = 0;
    this.you.value = this.handAt(0);
    this.lapStart = this.bpm;
    const lead = o.countIn ? this.seq.meter : 0;
    this.t0 = audioTime() + .12;
    this.b0 = this.cursor = -lead;
    this.status.value = lead ? 'counting' : 'playing';
    this.pausedAt = 0;
    void keepAwake(true);
    this.timer = window.setInterval(() => this.tick(), 25);
    this.tick();
    this.raf = requestAnimationFrame(this.frame);
  }

  stop(natural = false) {
    this.token++;
    if (this.status.value === 'stopped') return;
    clearInterval(this.timer);
    cancelAnimationFrame(this.raf);
    this.status.value = 'stopped';
    this.pausedAt = 0;
    this.chord.value = -1;
    if (!natural) silence();
    if (current.value === this) current.value = null;
    void keepAwake(false);
  }

  setSpeed(x: number) {
    if (this.status.value === 'counting' || this.status.value === 'playing') {
      // El cambio vale a partir de lo que aún no se ha programado, para no mover notas ya lanzadas.
      const t = this.t0 + (this.cursor - this.b0) * this.spb;
      this.t0 = t; this.b0 = this.cursor;
    }
    this.speed.value = x;
  }
  setRegion(r: [number, number] | null) {
    this.region.value = r;
    if (this.active.value) { const { loop, background, onEnd } = this.opt; void this.play({ loop, background, onEnd }) } // guía, batería y clic, como estén ahora
  }

  /** Al pasar a segundo plano el temporizador se frena: se adelanta trabajo para que no haya un corte. */
  hurry() { if (this.active.value && this.timer) this.tick() }

  private silentFor(h: 'L' | 'R', pass: number) { const y = this.handAt(pass); return y === 'both' || y === h }

  private tick() {
    const ahead = document.hidden ? 1.6 : .2, spb = this.spb;
    const until = this.b0 + (audioTime() + ahead - this.t0) / spb;
    if (until <= this.cursor) return;
    const from = this.cursor, [a, b] = this.span, L = b - a;
    const at = (g: number) => this.t0 + (g - this.b0) * spb;
    const once = this.seq.ends && !this.region.value && this.opt.loop !== true;

    for (let beat = Math.ceil(from - 1e-6); beat < until; beat++) {
      const inBar = ((beat % this.seq.meter) + this.seq.meter) % this.seq.meter;
      if (once && beat >= L) break;
      if (beat < 0 || this.metro.value) click(at(beat), inBar === 0);
    }
    for (let pass = Math.max(0, Math.floor(from / L)); pass * L < until; pass++) {
      if (once && pass > 0) break;
      const base = pass * L;
      for (const n of this.notes(pass)) {
        if (n.t < a - 1e-6) continue;
        if (n.t >= b - 1e-6) break;
        const g = base + n.t - a;
        if (g < from - 1e-6 || g >= until - 1e-6) continue;
        const mute = this.silentFor(n.h, pass);
        if (mute && !this.guide.value) continue;
        const v = n.v * (.96 + Math.random() * .08) * (mute ? .45 : 1);
        playNote(n.m, at(g) + (Math.random() - .5) * .006, Math.min(n.d, b - n.t) * spb * .98, v, this.trim);
      }
      if (this.drums.value && this.groove.length) {
        const M = this.seq.meter, end = once ? this.seq.chords[this.seq.chords.length - (this.cfg.end ? 1 : 0)]?.start ?? L : L;
        for (let bar = 0; bar * M < end; bar++) for (const h of this.groove) {
          const g = base + bar * M + swingTime(h.t, this.cfg.swing || 0);
          if (g >= from - 1e-6 && g < until - 1e-6 && g < base + end) playDrum(h.s, at(g), h.v);
        }
      }
    }
    this.cursor = until;
  }

  private frame = () => {
    if (this.status.value === 'stopped') return;
    const g = this.position();
    if (g >= 0) {
      if (this.status.value === 'counting') this.status.value = 'playing';
      const { pass, beat } = this.local(g), c = this.seq.chords;
      const once = this.seq.ends && !this.region.value && this.opt.loop !== true;
      if (once && pass > 0) { this.lapDone(); const end = this.opt.onEnd; this.stop(true); end?.(); return }
      if (pass !== this.laps.value) {
        this.lapDone();
        this.laps.value = pass;
        this.you.value = this.handAt(pass);
        if (this.climb.value && !this.region.value && pass % 2 === 0 && this.speed.value < 1) this.setSpeed(Math.min(1, Math.round((this.speed.value + .05) * 20) / 20));
      }
      let i = this.chord.value;
      if (i < 0 || i >= c.length || beat < c[i].start || beat >= c[i].start + c[i].dur) i = c.findIndex(x => beat >= x.start - 1e-6 && beat < x.start + x.dur);
      if (i !== this.chord.value) this.chord.value = i;
    }
    // requestAnimationFrame se detiene en segundo plano: ahí sigue el temporizador de tick().
    this.raf = requestAnimationFrame(this.frame);
  };

  /** En segundo plano no hay frames: comprueba si la pieza ha terminado. */
  checkEnd() {
    if (this.status.value !== 'playing' || !document.hidden) return;
    const [a, b] = this.span;
    if (this.seq.ends && !this.region.value && this.opt.loop !== true && this.position() >= b - a) { const end = this.opt.onEnd; this.stop(true); end?.() }
  }
  get background() { return !!this.opt.background }
}

document.addEventListener('visibilitychange', () => {
  const p = current.value;
  if (document.hidden) { if (p && !p.background) p.stop(); else p?.hurry() }
  else if (p?.active.value) { void keepAwake(true); void startAudio().then(ok => { if (!ok) p.stop() }) }
});
window.setInterval(() => current.value?.checkEnd(), 1000);
audioLost.subscribe(n => { if (n) current.peek()?.stop() });
