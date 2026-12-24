import { useSignal } from '@preact/signals';
import { audioTime, pianoProgress, pianoReady, pianoState, playNote, setSound, startAudio, loadPiano, type Instrument } from '../audio/engine';
import { stopAll } from '../audio/player';
import { ALL_STEPS } from '../content';
import { exportCode, importCode, replaceState, resetProgress, setSettings, settings, state, storageWorks } from '../state/store';
import { go } from '../ui/router';
import { InstallSection } from '../ui/install';
import { toast } from '../ui/toast';

const Seg = <T extends string | number>({ label, value, opts, on }: { label: string; value: T; opts: [T, string][]; on: (v: T) => void }) =>
  <div class="line"><span id={'l-' + label}>{label}</span><div class="seg" role="group" aria-label={label}>{opts.map(([v, n]) => <button key={v} aria-pressed={v === value} onClick={() => on(v)}>{n}</button>)}</div></div>;
const Switch = ({ label, note, value, on }: { label: string; note?: string; value: boolean; on: (v: boolean) => void }) =>
  <label class="line sw"><span>{label}{note && <small>{note}</small>}</span><input type="checkbox" role="switch" checked={value} onChange={e => on(e.currentTarget.checked)} /></label>;

async function sample() {
  stopAll();
  if (!(await startAudio())) return;
  await pianoReady();
  const t = audioTime() + .05;
  [[48, 0], [55, .28], [60, .56], [64, .84], [67, 1.12], [72, 1.4]].forEach(([m, d]) => playNote(m, t + d, 2.6 - d, .42 + d * .16));
}
export function Settings() {
  const s = settings.value, code = useSignal(''), sure = useSignal<'reset' | 'load' | null>(null), done = Object.keys(state.value.done).length;
  const sound = (p: Partial<typeof s>) => { setSettings(p); setSound(p) };
  const load = () => {
    const o = importCode(code.value);
    if (!o) { toast('Ese código no está completo. Cópialo entero desde el otro dispositivo.'); return }
    if (sure.value !== 'load') { sure.value = 'load'; return }
    replaceState(o); setSound(o.settings); sure.value = null; code.value = ''; toast('Progreso cargado.'); go('hoy');
  };
  const copy = async () => {
    const c = exportCode(); code.value = c;
    try { await navigator.clipboard.writeText(c); toast('Código copiado. Pégalo en Ajustes del otro dispositivo.') } catch { toast('Código listo: selecciónalo en el recuadro y cópialo.') }
  };
  return <div class="page settings">
    <h1>Ajustes</h1>
    {!storageWorks.value && <p class="warn">Este navegador no deja guardar datos, así que el progreso se perderá al cerrar. Suele pasar en modo privado.</p>}
    <section><h2>Sonido</h2>
      <Seg label="Piano" value={s.instrument} opts={[['grand', 'De cola'], ['felt', 'De fieltro'], ['electric', 'Eléctrico']] as [Instrument, string][]} on={v => { sound({ instrument: v }); void sample() }} />
      <p class="mute">{{ grand: 'Brillante y completo, para casi todo.', felt: 'Íntimo y suave, como tocar de noche con la sordina puesta.', electric: 'Dulce y redondo, para lo-fi, soul y jazz.' }[s.instrument]}{s.instrument !== 'electric' && pianoState.value === 'loading' ? ` Descargando: ${Math.round(pianoProgress.value * 100)} %.` : ''}</p>
      {pianoState.value === 'error' && <p class="warn">No se ha podido descargar el piano y suena el eléctrico. <button class="ex" onClick={() => void loadPiano()}>Reintentar</button></p>}
      <label class="line"><span>Volumen</span><input type="range" min="0" max="1" step=".05" value={s.volume} onInput={e => sound({ volume: +e.currentTarget.value })} /></label>
      <label class="line"><span>Eco de la sala</span><input type="range" min="0" max=".7" step=".05" value={s.reverb} onInput={e => sound({ reverb: +e.currentTarget.value })} /></label>
      <p><button class="btn alt" onClick={() => void sample()}>Probar el sonido</button></p>
      <p class="mute">¿No oyes nada en el iPhone? Sube el volumen y, si sigue igual, quita el modo silencio.</p></section>
    <section><h2>Al tocar</h2>
      <Switch label="Cuenta de entrada" note="Un compás de clics antes de empezar" value={s.countIn} on={v => setSettings({ countIn: v })} />
      <Switch label="Oír bajito lo que me toca" note="Una guía suave de la mano que tocas tú" value={s.guide} on={v => setSettings({ guide: v })} />
      <Switch label="Números de los dedos" note="Qué dedo toca cada nota; 1 es el pulgar y 5, el meñique" value={s.fingers} on={v => setSettings({ fingers: v })} />
      <Switch label="Tocar con las teclas del ordenador" note="A S D F… son las blancas; W E T Y U, las negras; Z y X cambian de octava" value={s.computerKeys} on={v => setSettings({ computerKeys: v })} /></section>
    <section><h2>Pantalla</h2>
      <Seg label="Nombres en las teclas" value={s.names} opts={[['do', 'Solo los Do'], ['all', 'Todos'], ['none', 'Ninguno']]} on={v => setSettings({ names: v })} />
      <Seg label="Tema" value={s.theme} opts={[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']]} on={v => setSettings({ theme: v })} /></section>
    <InstallSection />
    <section><h2>Tu práctica</h2>
      <p>Llevas {done} de {ALL_STEPS.length} pasos y has tocado {Object.keys(state.value.days).length} {Object.keys(state.value.days).length === 1 ? 'día' : 'días'}.</p>
      <h3>Pasar a otro dispositivo</h3>
      <p class="mute">Tu progreso vive en este navegador. Para seguir en otro, copia aquí el código y pégalo allí.</p>
      <textarea rows={3} spellcheck={false} aria-label="Código de progreso" placeholder="Pega aquí el código del otro dispositivo" value={code.value} onInput={e => { code.value = e.currentTarget.value; sure.value = null }} />
      <div class="row"><button class="btn alt" onClick={() => void copy()}>Copiar mi código</button><button class="btn alt" disabled={!code.value.trim()} onClick={load}>{sure.value === 'load' ? 'Sí, sustituir mi progreso' : 'Cargar código'}</button></div>
      <h3>Empezar de cero</h3>
      <p class="mute">Borra pasos, récords y días. Tus ajustes y las jams guardadas se quedan.</p>
      <div class="row">{sure.value === 'reset' ? <><button class="btn danger" onClick={() => { const before = state.value; resetProgress(); sure.value = null; toast('Progreso borrado.', () => replaceState(before)) }}>Sí, borrar mi progreso</button><button class="btn alt" onClick={() => { sure.value = null }}>Cancelar</button></> : <button class="btn alt" onClick={() => { sure.value = 'reset' }}>Borrar mi progreso</button>}</div></section>
    <section><h2>Acerca de</h2>
      <p><a href="#portada">Ver la portada</a></p>
      <p><b>Privacidad.</b> No hay cuentas, anuncios ni analítica. Lo que haces se guarda solo en tu navegador y no se envía a ningún sitio.</p>
      <p><b>Créditos.</b> Piano: Salamander Grand Piano, de Alexander Holm (<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>), recortado y recodificado. Letra: Gabarito y Atkinson Hyperlegible Next (licencia OFL). Algunos patrones se inspiran en lecciones de Birds Piano Academy y de Pro Piano Series (Steve Rosen), enlazadas en Vídeos.</p>
      <p class="mute">Versión {__VERSION__}</p></section>
  </div>;
}
