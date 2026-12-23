/** Biblioteca: teoría, acordes, patrones, progresiones y glosario. */
import { useSignal } from '@preact/signals';
import { useEffect, useMemo } from 'preact/hooks';
import { audioTime, pianoReady, playNote, startAudio } from '../audio/engine';
import { Player, stopAll } from '../audio/player';
import { CHAPTERS, GLOSSARY, PATTERNS, chapterById, ROMANS_FROM } from '../content';
import { chordLong, chordName, chordTones, INTERVAL_NAMES, INVERSIONS, inversionVoicing, parseRoman, QUALITIES, range, romanText, tonic, toneName, type Tone } from '../music/theory';
import { handShape } from '../music/fingers';
import { settings, state, update } from '../state/store';
import { Icon } from '../ui/icons';
import { rangeOf, StageModel } from '../ui/model';
import { go, previous } from '../ui/router';
import { Stage } from '../ui/Stage';
import { Blocks, ProgList, Rich } from '../ui/Text';
import { Demo, Missing, Performance } from './Step';

const TABS = [['chuletas', 'Chuletas'], ['teoria', 'Teoría'], ['acordes', 'Acordes'], ['patrones', 'Patrones'], ['progresiones', 'Progresiones'], ['glosario', 'Glosario']];
export const Head = ({ on, lead }: { on: string; lead: string }) => <div class="wrap head"><h1>Biblioteca</h1><nav class="tabs" aria-label="Biblioteca">{TABS.map(([k, n]) => <a key={k} href={'#' + k} aria-current={on === k ? 'page' : undefined}>{n}</a>)}</nav><p class="lead">{lead}</p></div>;
const useModel = () => { const m = useMemo(() => new StageModel(), []); useEffect(() => () => m.stop(), []); return m };

export function Theory() {
  const read = state.value.read;
  return <><Head on="teoria" lead="Trece capítulos cortos para entender lo que tocas. Se leen en orden o se consultan sueltos, y todo lo que se explica se puede oír." />
    <div class="wrap"><ol class="chapters">{CHAPTERS.map((c, i) => <li key={c.id} data-done={read.includes(c.id)}><a href={'#teoria-' + c.id}><span class="n">{i + 1}</span><span class="t"><b>{c.title}</b><span>{c.summary}</span></span></a></li>)}</ol></div></>;
}
export function ChapterView({ id }: { id: string }) {
  const c = chapterById(id), model = useModel(), r = useMemo(() => (c ? rangeOf(c.body) : ([48, 83] as [number, number])), [id]);
  const i = CHAPTERS.findIndex(x => x.id === id);
  useEffect(() => { if (c) update(s => ({ read: s.read.includes(id) ? s.read : [...s.read, id] })) }, [id]);
  if (!c) return <Missing />;
  return <article class="step theory">
    <header class="bar"><a class="ic" aria-label="Todos los capítulos" href="#teoria"><Icon n="back" /></a><p class="where">Teoría, capítulo {i + 1} de {CHAPTERS.length}</p></header>
    <div class="read"><h1>{c.title}</h1><p class="lead">{c.summary}</p>
      <Blocks body={c.body} model={model} />
      <p><a class="btn alt" href={'#nivel-' + c.level}>Practicarlo en el nivel {c.level}</a></p>
      <nav class="pair">{i > 0 && <a href={'#teoria-' + CHAPTERS[i - 1].id}>Anterior: {CHAPTERS[i - 1].title}</a>}{i < CHAPTERS.length - 1 && <a href={'#teoria-' + CHAPTERS[i + 1].id}>Siguiente: {CHAPTERS[i + 1].title}</a>}</nav></div>
    <div class="field demo"><Demo model={model} range={r} romans /></div>
  </article>;
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function Glossary() {
  const q = useSignal(''), n = plain(q.value.trim());
  const list = GLOSSARY.filter(g => !n || plain(g.term + ' ' + g.def).includes(n)).sort((a, b) => a.term.localeCompare(b.term, 'es'));
  return <><Head on="glosario" lead="Las palabras que usa la app, en dos líneas." />
    <div class="wrap"><label class="search"><Icon n="buscar" /><input type="search" value={q.value} placeholder="Buscar un término" aria-label="Buscar un término" onInput={e => { q.value = e.currentTarget.value }} /></label>
      {list.length ? <dl class="gloss">{list.map(g => <div key={g.term}><dt>{g.term}</dt><dd><Rich t={g.def} /> <a href={'#teoria-' + g.chapter}>Ver en Teoría</a></dd></div>)}</dl>
        : <p>No hay ningún término con «{q.value}». Prueba con otra palabra o mira los capítulos de <a href="#teoria">Teoría</a>.</p>}</div></>;
}
export function Progressions() {
  const model = useModel();
  return <><Head on="progresiones" lead="Doce progresiones que llevan décadas funcionando. Escúchalas y llévate al Jam la que te guste." />
    <div class="field demo pin"><Demo model={model} range={[36, 83]} romans /></div><div class="wrap"><ProgList model={model} /></div></>;
}
export function Patterns() {
  const f = useSignal(''), tags = [...new Set(PATTERNS.map(p => p.tag))];
  return <><Head on="patrones" lead="Formas de acompañar y adornos sueltos. Cada uno con sus pasos, su porqué y su música." />
    <div class="wrap"><div class="chips">{['', ...tags].map(t => <button key={t} aria-pressed={f.value === t} onClick={() => { f.value = t }}>{t || 'Todos'}</button>)}</div>
      <ul class="cards">{PATTERNS.filter(p => !f.value || p.tag === f.value).map(p => <li key={p.id}><a href={'#patron-' + p.id}><small>{p.tag}, {p.minutes} min</small><b>{p.title}</b><span>{p.hook}</span><small>{p.difficulty}. Desde el nivel {p.level}</small></a></li>)}</ul></div></>;
}
export function PatternView({ id }: { id: string }) {
  const p = PATTERNS.find(x => x.id === id), v = useSignal(0), from = useMemo(() => (/^paso-/.test(previous.route) ? previous.route : ''), []);
  const music = p?.variants?.[v.value]?.music || p?.music, player = useMemo(() => (music ? new Player(music) : null), [music]);
  useEffect(() => () => stopAll(), []);
  if (!p || !player) return <Missing />;
  return <article class="step" data-playing={player.active.value}>
    <header class="bar"><a class="ic" aria-label={from ? 'Volver al paso' : 'Todos los patrones'} href={'#' + (from || 'patrones')}><Icon n="back" /></a><p class="where">{p.tag}, {p.difficulty.toLowerCase()}</p></header>
    <div class="read"><h1>{p.title}</h1><p class="lead">{p.hook}</p>
      {p.variants && <><h3>Versiones</h3><div class="chips">{p.variants.map((x, i) => <button key={x.name} aria-pressed={i === v.value} onClick={() => { stopAll(); v.value = i }}>{x.name}</button>)}</div><p>{p.variants[v.value].note}</p></>}
      <div class="prose"><h3>Cómo se toca</h3><ol class="items">{p.steps.map((s, i) => <li key={i}><span><Rich t={s} /></span></li>)}</ol><h3>Por qué funciona</h3><p><Rich t={p.why} /></p><h3>Para seguir</h3><ul class="items">{p.ideas.map((s, i) => <li key={i}><span><Rich t={s} /></span></li>)}</ul></div>
      {p.source && <p class="mute">Inspirado en la lección <a href={p.source.url} target="_blank" rel="noopener">{p.source.title}</a>, de {p.source.author} (vídeo en inglés). <a href="#videos">Más vídeos</a></p>}
      <p><button class="btn alt" onClick={() => { const { arr, end, ...b } = player.cfg; void arr; void end; update(() => ({ draft: b })); go('crear') }}>Llevar al Jam</button></p></div>
    <div class="field"><Performance key={v.value} player={player} romans={p.level >= ROMANS_FROM} /></div>
  </article>;
}

const MAJ = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], MIN = ['i', 'ii°', 'bIII', 'iv', 'V', 'bVI', 'bVII'];
const SHOWN = ['maj', 'min', 'dom7', 'maj7', 'm7', 'sus2', 'sus4', 'add9', 'six', 'dim', 'm7b5', 'aug'];
export function Chords({ family }: { family?: string }) {
  const root = useSignal(family ? +family % 12 || 0 : 0), q = useSignal('maj'), inv = useSignal(0), key = useSignal(root.value), min = useSignal(false);
  const chord = { r: tonic(root.value, ['min', 'm7', 'dim', 'm7b5'].includes(q.value)) as Tone, q: q.value }, tn = chordTones(chord), n = Math.min(inv.value, tn.length - 1), v = inversionVoicing(chord, n);
  const model = useModel(), T = tonic(key.value, min.value);
  const show = () => { model.marks.value = v.map((m, i) => ({ m, c: 'R', t: toneName(tn.find(t => t.pc === m % 12)!), f: settings.peek().fingers ? handShape(v, 'R')?.[i] : undefined })) };
  useEffect(show, [root.value, q.value, n, settings.value.fingers]);
  const sound = async (arp: boolean, vv = v) => { stopAll(); if (!(await startAudio())) return; await pianoReady(3000); const t = audioTime() + .04; vv.forEach((m, i) => playNote(m, t + (arp ? i * .24 : 0), 1.8, .62)) };
  const set = (f: () => void) => { f(); setTimeout(() => void sound(false, inversionVoicing({ r: tonic(root.value, ['min', 'm7', 'dim', 'm7b5'].includes(q.value)), q: q.value }, Math.min(inv.value, QUALITIES[q.value].iv.length - 1)))) };
  return <><Head on="acordes" lead="Cualquier acorde, en cualquier posición: míralo, óyelo y cópialo en tu piano." />
    <div class="field demo pin"><p class="caption"><b>{chordName(chord)}</b> <span>{chordLong(chord)}, {INVERSIONS[n]}</span></p><Stage marks={model.marks} range={[60, 88]} roll={false} />
      <div class="acts"><button class="btn sun" onClick={() => void sound(false)}><Icon n="play" s={18} /> Tocar</button><button class="btn ghost" onClick={() => void sound(true)}>Nota a nota</button></div></div>
    <div class="wrap two">
      <section><h2>Elige</h2>
        <h3>Nota</h3><div class="chips tight">{range(12).map(i => <button key={i} aria-pressed={root.value === i} onClick={() => set(() => { root.value = i })}>{toneName(tonic(i))}</button>)}</div>
        <h3>Tipo</h3><div class="chips tight">{SHOWN.map(k => <button key={k} aria-pressed={q.value === k} title={QUALITIES[k].n} onClick={() => set(() => { q.value = k })}>{k === 'maj' ? 'mayor' : k === 'min' ? 'menor' : k === 'dim' ? 'dism.' : k === 'aug' ? 'aum.' : QUALITIES[k].s}</button>)}</div>
        <h3>Posición</h3><div class="chips tight">{INVERSIONS.slice(0, tn.length).map((x, i) => <button key={x} aria-pressed={n === i} onClick={() => set(() => { inv.value = i })}>{i ? x : 'Fundamental'}</button>)}</div></section>
      <section><h2>Sus notas</h2>
        <table><tbody>{tn.map(t => <tr key={t.lab}><th>{toneName(t)}</th><td>{INTERVAL_NAMES[t.lab!]}</td></tr>)}</tbody></table>
        <h3>La familia de una tonalidad</h3>
        <div class="picks"><label class="pick"><span>Tonalidad</span><select value={key.value} onChange={e => { key.value = +e.currentTarget.value }}>{range(12).map(i => <option key={i} value={i}>{toneName(tonic(i, min.value))}</option>)}</select></label>
          <label class="pick"><span>Modo</span><select value={min.value ? 1 : 0} onChange={e => { min.value = e.currentTarget.value === '1' }}><option value="0">Mayor</option><option value="1">Menor</option></select></label></div>
        <div class="add">{(min.value ? MIN : MAJ).map(t => { const c = parseRoman(t, T)!; return <button key={t} onClick={() => set(() => { root.value = c.r.pc; q.value = c.q; inv.value = 0 })}>{chordName(c)}<small>{romanText(t)}</small></button> })}</div></section>
    </div></>;
}
