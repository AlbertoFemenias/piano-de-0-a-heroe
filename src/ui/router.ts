import { signal } from '@preact/signals';
import { stopAll } from '../audio/player';

const read = () => { const h = location.hash.slice(1); try { return decodeURIComponent(h) } catch { return h } };
export const route = signal(read());
/** Pantalla de la que se viene, para ofrecer la vuelta. */
export const previous = { route: '' };
window.addEventListener('hashchange', () => { stopAll(); previous.route = route.value; route.value = read(); window.scrollTo(0, 0) });
export function go(r: string) { if (r === route.value) window.scrollTo(0, 0); else location.hash = r }
/** Última pantalla con menú: a ella vuelve la X, se hayan recorrido los pasos que se hayan recorrido. */
export const origin = { route: '' };
export function leave(fallback: string) { go(origin.route || fallback) }
