import { signal } from '@preact/signals';
import { stopAll } from '../audio/player';

const read = () => { const h = location.hash.slice(1); try { return decodeURIComponent(h) } catch { return h } };
export const route = signal(read());
/** Pantalla de la que se viene, para ofrecer la vuelta. */
export const previous = { route: '' };
const heights = new Map<string, number>();
try { history.scrollRestoration = 'manual' } catch { /* sin soporte */ }
window.addEventListener('scroll', () => { heights.set(route.peek(), window.scrollY) }, { passive: true });
window.addEventListener('hashchange', () => {
  stopAll();
  const to = read(), back = to === origin.route && to !== route.value ? heights.get(to) || 0 : 0;
  previous.route = route.value; route.value = to;
  // Al salir de un paso o una pieza se vuelve a la altura de la lista en la que estabas.
  window.scrollTo(0, 0);
  if (back) requestAnimationFrame(() => { if (route.peek() === to) window.scrollTo(0, back) });
});
export function go(r: string) { if (r === route.value) window.scrollTo(0, 0); else location.hash = r }
/** Última pantalla con menú: a ella vuelve la X, se hayan recorrido los pasos que se hayan recorrido. */
export const origin = { route: '' };
export function leave(fallback: string) { go(origin.route || fallback) }
