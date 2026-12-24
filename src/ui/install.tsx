/** Llevar la app a la pantalla de inicio. Además de cómoda, así el navegador no borra el progreso. */
import { signal } from '@preact/signals';
import { state, update } from '../state/store';

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const offer = signal<InstallEvent | null>(null);
const installed = signal(matchMedia('(display-mode: standalone)').matches || !!(navigator as unknown as { standalone?: boolean }).standalone);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer.value = e as InstallEvent });
window.addEventListener('appinstalled', () => { installed.value = true; offer.value = null });

// Un iPad moderno dice ser un Mac, pero tiene pantalla táctil.
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let framed = true;
try { framed = window.self !== window.top } catch { /* marco de otro origen */ }
export const canInstall = () => !installed.value && !framed;

const ask = async () => { const e = offer.value; if (!e) return; offer.value = null; await e.prompt() };

function How() {
  if (isIOS()) return <p>En Safari, pulsa <b>Compartir</b> y después <b>Añadir a pantalla de inicio</b>. La app instalada empieza vacía: antes, copia tu código en Ajustes y pégalo en ella.</p>;
  if (offer.value) return <p><button class="btn alt" onClick={() => void ask()}>Instalar Pianoodle</button></p>;
  return <p>{/Android/.test(navigator.userAgent) ? <>Abre el menú del navegador y elige <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.</> : <>En Chrome o Edge, usa el icono de instalar de la barra de direcciones. En Safari para Mac, <b>Archivo</b> y <b>Añadir al Dock</b>.</>}</p>;
}
export function InstallSection() {
  if (!canInstall()) return null;
  return <section id="instalar"><h2>Tenerla como una app</h2><p class="mute">Se abre a pantalla completa y funciona sin conexión.{isIOS() ? ' Además, Safari puede borrar lo guardado por una web que no abres en una semana; con la app instalada no pasa.' : ''}</p><How /></section>;
}
const SEEN = 'aviso-instalar';
/** En Hoy, a partir del tercer día y una sola vez. */
export function InstallNote() {
  const s = state.value;
  if (!canInstall() || !(isIOS() || offer.value) || s.read.includes(SEEN) || Object.keys(s.days).length < 3) return null;
  return <section class="wrap"><div class="install"><h2>{isIOS() ? 'Protege tu progreso' : 'Ten Pianoodle a mano'}</h2>
    <p>{isIOS() ? 'Safari puede borrar lo guardado si pasas una semana sin abrir la web. Con Pianoodle en tu pantalla de inicio no pasa.' : 'Instálala y se abrirá como una app más, también sin conexión.'}</p><How />
    <div class="row">{isIOS() && <a class="btn alt" href="#ajustes">Copiar mi código</a>}<button class="btn alt" onClick={() => update(x => ({ read: [...x.read, SEEN] }))}>Entendido</button></div></div></section>;
}
