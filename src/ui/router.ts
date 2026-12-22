import { signal } from '@preact/signals';
import { stopAll } from '../audio/player';

const read = () => decodeURIComponent(location.hash.slice(1));
export const route = signal(read());
window.addEventListener('hashchange', () => { stopAll(); route.value = read(); window.scrollTo(0, 0) });
export function go(r: string) { if (r === route.value) window.scrollTo(0, 0); else location.hash = r }
/** Última pantalla con menú: a ella vuelve la X, se hayan recorrido los pasos que se hayan recorrido. */
export const origin = { route: '' };
export function leave(fallback: string) { go(origin.route || fallback) }
