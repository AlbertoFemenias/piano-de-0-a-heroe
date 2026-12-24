/** Lo que un escenario puede mostrar: un reproductor, unas teclas marcadas y un rótulo. */
import { signal, type Signal } from '@preact/signals';
import { audioTime, heardTime, pianoReady, playNote, startAudio } from '../audio/engine';
import { Player, stopAll } from '../audio/player';
import { chordName, chordLong, chordTones, inversionName, inversionVoicing, nameInChord, nearestBass, nearestVoicing, noteName, parseRoman, romanText, spell, stack, tonic, bassTone } from '../music/theory';
import type { Block, Example } from '../content';
import type { Mark } from './Stage';
import { go } from './router';
import { update } from '../state/store';
import { keyRange } from '../music/sequence';

export interface Caption { title: string; sub?: string }
export class StageModel {
  readonly player: Signal<Player | null> = signal(null);
  readonly marks = signal<Mark[]>([]);
  readonly caption = signal<Caption | null>(null);
  readonly running = signal<string | null>(null);
  private token = 0;
  private timers: number[] = [];

  clear() { this.token++; this.timers.forEach(clearTimeout); this.timers = []; this.running.value = null }
  stop() { this.clear(); stopAll() }

  /** Reproduce una serie de pasos: cada uno suena, se marca en el teclado y cambia el rótulo. */
  async sequence(id: string, steps: { notes: { m: number; d: number; v: number; at?: number }[]; dur: number; marks: Mark[]; caption: Caption }[]) {
    this.stop();
    const token = this.token;
    this.player.value = null;
    this.running.value = id;
    if (!(await startAudio())) { if (token === this.token) this.running.value = null; return }
    await pianoReady(4000);
    if (token !== this.token) return;
    let t = audioTime() + .06;
    const lag = audioTime() - heardTime();
    for (const s of steps) {
      s.notes.forEach(n => playNote(n.m, t + (n.at || 0), n.d, n.v));
      this.timers.push(window.setTimeout(() => { this.marks.value = s.marks; this.caption.value = s.caption }, Math.max(0, (t + lag - audioTime()) * 1000)));
      t += s.dur;
    }
    this.timers.push(window.setTimeout(() => { if (token === this.token) this.running.value = null }, (t - audioTime()) * 1000));
  }

  async music(id: string, cfg: Player['cfg'], o: { metro?: boolean } = {}) {
    if (this.running.value === id) { this.stop(); return }
    this.stop();
    const p = new Player(cfg), token = this.token;
    this.marks.value = [];
    this.caption.value = null;
    this.player.value = p;
    this.running.value = id;
    await p.play({ you: null, metro: !!o.metro, drums: undefined });
    if (token !== this.token) return;
    const off = p.status.subscribe(s => { if (s === 'stopped' && this.running.value === id) { this.running.value = null; queueMicrotask(() => off?.()) } });
  }

  run(id: string, e: Example) {
    if (e.k === 'music') return void this.music(id, e.cfg, e);
    if (e.k === 'jam') { update(() => ({ draft: e.cfg })); go('crear'); return }
    if (e.k === 'family') { go('acordes-' + e.key); return }
    if (e.k === 'go') { go(e.to); return }
    if (e.k === 'chord') {
      const ch = { r: spell([0, 2, 4, 5, 7, 9, 11][e.root[0]] + e.root[1], e.root[0]), q: e.q }, tn = chordTones(ch), v = inversionVoicing(ch, e.inv);
      const marks: Mark[] = v.map(m => ({ m, c: 'R', t: nameInChord(m, tn) })), caption = { title: chordName(ch), sub: `${chordLong(ch)}, ${inversionName(v, tn)}` };
      return void this.sequence(id, [{ notes: [...v.map(m => ({ m, d: 1.4, v: .62 })), ...v.map((m, i) => ({ m, d: .8, v: .56, at: 1.5 + i * .22 }))], dur: 2.6, marks, caption }]);
    }
    if (e.k === 'prog') {
      const T = tonic(e.key, e.min);
      let pv: number[] | null = null, pb: number | null = null;
      return void this.sequence(id, e.steps.map(([tok, notes]) => {
        const ch = parseRoman(tok, T)!, tn = chordTones(ch), pcs = tn.map(t => t.pc);
        const v: number[] = notes || (e.smooth && pv ? nearestVoicing(pcs, pv) : stack(pcs, 60)), b: number = nearestBass(bassTone(ch, tn).pc, pb);
        pv = v; pb = b;
        return {
          notes: [b, ...v].map(m => ({ m, d: 1.1, v: m === b ? .66 : .6 })), dur: 1.15,
          marks: [{ m: b, c: 'L' as const, t: nameInChord(b, tn) }, ...v.map(m => ({ m, c: 'R' as const, t: nameInChord(m, tn) }))],
          caption: { title: chordName(ch), sub: `${romanText(tok)}, ${inversionName(v, tn)}` }
        };
      }));
    }
    // «Do 1» es la nota Do con el dedo 1.
    const all = e.notes.map(([m, l]): Mark => { const [, t, f] = /^(.*?)(?: ([1-5]))?$/.exec(l)!; return { m, c: m < 60 ? 'L' : 'R', t, f: f ? +f : undefined } });
    if (e.k === 'together') return void this.sequence(id, [{ notes: e.notes.map(([m]) => ({ m, d: 1.7, v: .62 })), dur: 1.8, marks: all, caption: { title: e.notes.map(n => n[1]).join(' + ') } }]);
    return void this.sequence(id, e.notes.map(([m], i) => ({
      notes: [{ m, d: .62, v: .62 }], dur: .42,
      marks: all.slice(0, i + 1).filter((k, j) => j === i || k.m !== all[i].m).map((k, j, a) => ({ ...k, c: j === a.length - 1 ? k.c : (('g' + k.c) as Mark['c']) })), caption: { title: all[i].t!, sub: all[i].f ? `Dedo ${all[i].f}` : e.notes.map(n => n[1]).join(' ') }
    })));
  }
  showNote(m: number) { this.caption.value = { title: noteName(m) } }
}

/** Zona del teclado que usan los ejemplos de un texto. */
export function rangeOf(body: Block[]): [number, number] {
  const ms: { m: number }[] = [{ m: 48 }, { m: 79 }];
  for (const b of body) for (const e of 'ex' in b ? b.ex : 'li' in b ? b.li.flatMap(l => l.ex || []) : [])
    if (e.k === 'notes' || e.k === 'together') e.notes.forEach(([m]) => ms.push({ m })); else if (e.k === 'music' || e.k === 'prog') ms.push({ m: 40 });
  return keyRange(ms);
}
