/** Lo que no cabe en la barra del móvil. */
import { Icon } from '../ui/icons';
const LINKS = [['entrenar', 'entrenar', 'Entrenar', 'Juegos de oído, acordes, ritmo y progresiones'], ['biblioteca', 'chuletas', 'Biblioteca', 'Chuletas, teoría, acordes, patrones y glosario'], ['ajustes', 'ajustes', 'Ajustes', 'Sonido, dedos, tema y copia de tu progreso']];
export const More = () => <div class="page"><h1>Más</h1><ul class="rep">{LINKS.map(([i, to, n, t]) => <li key={to}><a href={'#' + to}><Icon n={i} /><span class="t"><b>{n}</b><span>{t}</span></span></a></li>)}</ul></div>;
