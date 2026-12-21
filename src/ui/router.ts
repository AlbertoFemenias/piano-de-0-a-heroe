import { signal } from '@preact/signals';
import { stopAll } from '../audio/player';

const read = () => decodeURIComponent(location.hash.slice(1));
export const route = signal(read());
let depth = 0;
window.addEventListener('hashchange', () => { stopAll(); route.value = read(); window.scrollTo(0, 0) });
export function go(r: string) { if (r === route.value) window.scrollTo(0, 0); else { depth++; location.hash = r } }
/** Vuelve atrás dentro de la app; si se llegó por un enlace directo, va a `fallback`. */
export function back(fallback: string) { if (depth > 0) { depth--; history.back() } else go(fallback) }
