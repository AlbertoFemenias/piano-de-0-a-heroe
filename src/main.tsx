import { render } from 'preact';
import { effect } from '@preact/signals';
import { useErrorBoundary } from 'preact/hooks';
import { audioLost, setSound } from './audio/engine';
import { current, stopAll } from './audio/player';
import { addPractice, exportCode, settings, state, storageWorks } from './state/store';
import { installComputerKeys, lastTouch } from './ui/live';
import { origin, route } from './ui/router';
import { LevelPanel } from './ui/levels';
import { Icon } from './ui/icons';
import { Toast, toast } from './ui/toast';
import { Home, Logo } from './views/Home';
import { Welcome } from './views/Welcome';
import { Today } from './views/Today';
import { LevelView, RouteView } from './views/Route';
import { Missing, PieceView, StepView } from './views/Step';
import { Create, Jam } from './views/Jam';
import { GameView, Train } from './views/Train';
import { ChapterView, Chords, Glossary, Patterns, PatternView, Progressions, Theory } from './views/Library';
import { SheetList, SheetView } from './views/Sheets';
import { Pieces } from './views/Pieces';
import { Videos } from './views/Videos';
import { More } from './views/More';
import { Settings } from './views/Settings';
import './styles.css';

type Area = 'hoy' | 'ruta' | 'piezas' | 'videos' | 'mas' | 'jam' | 'entrenar' | 'biblioteca' | 'ajustes';
interface Screen { el: preact.JSX.Element; area?: Area; full?: boolean; title: string }
function resolve(r: string, started: boolean): Screen {
  const i = r.indexOf('-'), head = i < 0 ? r : r.slice(0, i), arg = i < 0 ? '' : r.slice(i + 1);
  switch (head) {
    case '': return started ? { el: <Today />, area: 'hoy', title: 'Hoy' } : { el: <Home />, full: true, title: '' };
    case 'portada': return { el: <Home />, full: true, title: '' };
    case 'empezar': return { el: <Welcome />, full: true, title: 'Empezar' };
    case 'hoy': return started ? { el: <Today />, area: 'hoy', title: 'Hoy' } : { el: <Welcome />, full: true, title: 'Empezar' };
    case 'ruta': return { el: <RouteView />, area: 'ruta', title: 'La ruta' };
    case 'nivel': return { el: <LevelView n={+arg} />, area: 'ruta', title: `Nivel ${arg}` };
    case 'paso': return { el: <StepView id={arg} />, full: true, title: 'Paso' };
    case 'pieza': return { el: <PieceView key={arg} id={arg} />, full: true, title: 'Pieza' };
    case 'piezas': return { el: <Pieces />, area: 'piezas', title: 'Piezas' };
    case 'videos': return { el: <Videos />, area: 'videos', title: 'Vídeos' };
    case 'mas': return { el: <More />, area: 'mas', title: 'Más' };
    case 'jam': return { el: <Jam />, area: 'jam', title: 'Jam' };
    case 'crear': return { el: <Create />, area: 'jam', title: 'Crear' };
    case 'entrenar': return { el: <Train />, area: 'entrenar', title: 'Entrenar' };
    case 'juego': return { el: <GameView id={arg} />, full: true, title: 'Entrenar' };
    case 'biblioteca': case 'chuletas': return { el: <SheetList />, area: 'biblioteca', title: 'Chuletas' };
    case 'chuleta': return { el: <SheetView key={arg} id={arg} />, area: 'biblioteca', title: 'Chuleta' };
    case 'teoria': return arg ? { el: <ChapterView key={arg} id={arg} />, full: true, title: 'Teoría' } : { el: <Theory />, area: 'biblioteca', title: 'Teoría' };
    case 'acordes': return { el: <Chords family={arg} />, area: 'biblioteca', title: 'Acordes' };
    case 'patrones': return { el: <Patterns />, area: 'biblioteca', title: 'Patrones' };
    case 'patron': return { el: <PatternView key={arg} id={arg} />, full: true, title: 'Patrón' };
    case 'progresiones': return { el: <Progressions />, area: 'biblioteca', title: 'Progresiones' };
    case 'glosario': return { el: <Glossary />, area: 'biblioteca', title: 'Glosario' };
    case 'ajustes': return { el: <Settings />, area: 'ajustes', title: 'Ajustes' };
    default: return { el: <Missing />, area: 'hoy', title: 'No encontrada' };
  }
}
const NAV: [Area, string, string][] = [['hoy', 'Hoy', 'hoy'], ['ruta', 'Ruta', 'ruta'], ['piezas', 'Piezas', 'piezas'], ['jam', 'Jam', 'jam'], ['videos', 'Vídeos', 'videos'], ['mas', 'Más', 'mas'], ['entrenar', 'Entrenar', 'entrenar'], ['biblioteca', 'Biblioteca', 'chuletas'], ['ajustes', 'Ajustes', 'ajustes']];

/** En el móvil no caben todas: estas van dentro de «Más». */
const INSIDE = new Set<Area>(['entrenar', 'biblioteca', 'ajustes']);

function App() {
  const [error, reset] = useErrorBoundary(e => { console.error(e); stopAll() });
  const s = resolve(route.value, state.value.started);
  if (!s.full) origin.route = route.value || 'hoy';
  document.title = (s.title ? s.title + ' | ' : '') + 'Pianoodle';
  if (error) return <section class="page"><h1>Algo ha fallado en esta pantalla</h1><p>Tu progreso está guardado. Vuelve a cargar la página y, si se repite, guarda este código antes de nada:</p><textarea readOnly rows={3}>{exportCode()}</textarea><p><button class="btn" onClick={() => { reset(); location.hash = 'hoy'; location.reload() }}>Volver a cargar</button></p></section>;
  return <div class="app" data-full={!!s.full}>
    <a class="skip" href="#contenido" onClick={e => { e.preventDefault(); document.querySelector<HTMLElement>('main')?.focus() }}>Ir al contenido</a>
    {!s.full && <nav class="nav" aria-label="Principal"><a class="brand" href="#hoy"><Logo /><span>Pianoodle</span></a>
      {NAV.map(([a, n, to]) => <a key={a} class={a === 'mas' ? 'more' : INSIDE.has(a) ? 'inside' : undefined} href={'#' + to} aria-current={s.area === a ? 'page' : undefined} data-has={a === 'mas' && !!s.area && INSIDE.has(s.area)}><Icon n={a} /><span>{n}</span></a>)}</nav>}
    <main tabIndex={-1}>{s.el}</main>
    <LevelPanel />
    <Toast />
  </div>;
}

effect(() => { const t = settings.value.theme; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t });
setSound(settings.peek());
audioLost.subscribe(n => { if (n) toast('El sonido se ha cortado. Pulsa Tocar para seguir.') });
installComputerKeys();
effect(() => { if (!storageWorks.value) toast('Este navegador no deja guardar el progreso. Copia tu código en Ajustes antes de cerrar.') });

// Minutos de práctica: cuentan las pantallas de tocar mientras están a la vista y hay actividad.
let seen = Date.now();
for (const e of ['pointerdown', 'keydown', 'wheel'] as const) window.addEventListener(e, () => { seen = Date.now() }, { passive: true });
window.setInterval(() => {
  const playing = !!current.peek(), view = /^(paso|pieza|juego|jam|crear|patron|chuleta-|teoria-)/.test(route.peek());
  if ((playing && (!document.hidden || current.peek()!.background)) || (view && !document.hidden && Date.now() - Math.max(seen, lastTouch.at) < 180000)) addPractice(10);
}, 10000);

document.getElementById('app')!.replaceChildren();
render(<App />, document.getElementById('app')!);
// En un marco aislado, el simple acceso a serviceWorker lanza un error: la app funciona igual sin él.
try {
  if (import.meta.env.PROD && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker?.register('sw.js').catch(() => { /* sin modo sin conexión */ });
} catch { /* marco aislado */ }
