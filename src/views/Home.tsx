/** Portada: se entiende tocando. El primer teclado ya suena. */
import { useSignal } from '@preact/signals';
import { useEffect, useMemo } from 'preact/hooks';
import { loadPiano } from '../audio/engine';
import { Player, stopAll } from '../audio/player';
import { BLOCKS, CHAPTERS, LEVELS, PATTERNS, STYLES } from '../content';
import { state } from '../state/store';
import { go } from '../ui/router';
import { Stage } from '../ui/Stage';
import { PlayButton } from '../ui/Transport';

const HERO = { custom: 'I vi IV V', key: 6, lh: 'balada', rh: 'arpeg', bpm: 74, color: 'pop' as const, voic: 'smooth' as const, drums: 'balada' };
export function Home() {
  const player = useMemo(() => new Player(HERO), []), tried = useSignal(0), back = state.value.started;
  useEffect(() => { void loadPiano(); return () => stopAll() }, []);
  const range: [number, number] = innerWidth < 700 ? [53, 83] : [41, 88];
  const start = () => go(back ? 'hoy' : 'empezar'), on = player.active.value;
  const again = <button class="btn sun big" onClick={start}>{back ? 'Seguir donde lo dejé' : 'Empezar'}</button>;
  return <div class="home">
    <section class="hero field">
      <div class="say">
        <p class="mark"><Logo /> Pianoodle</p>
        <h1>Improvisa al piano desde el primer minuto</h1>
        <p class="lead">Acordes, ritmos, adornos y cómo combinarlos para improvisar y crear tu propia música, sin partituras. No es para aprenderte canciones de memoria: es para sentarte al piano y que salga algo tuyo.</p>
        <div class="row">{again}</div>
      </div>
      <div class="try">
        <p class="hint"><PlayButton player={player} onPlay={() => void player.play({ you: 'R', drums: 'x' })} /><span>{tried.value > 5 ? <b>Eso es improvisar. Así empieza el nivel 1.</b> : on ? <><b>Ahora toca las teclas negras.</b> Cualquiera, en el orden que quieras: ninguna suena mal.</> : <><b>Pruébalo aquí.</b> Pon la base y toca las teclas negras.</>}</span></p>
        <Stage player={player} range={range} scale={on ? { root: 6, iv: [0, 2, 4, 7, 9] } : null} onKey={m => { if (on && [1, 3, 6, 8, 10].includes(m % 12)) tried.value++ }} />
      </div>
    </section>

    <section class="wrap how">
      <h2>Siempre sabes qué tocar a continuación</h2>
      <ol>
        <li><b>Calientas</b> con una pieza que ya sabes, para no olvidarla.</li>
        <li><b>Aprendes</b> uno o dos pasos nuevos. Las notas caen sobre el teclado; tú eliges qué mano tocas y la app hace la otra. Se guarda a qué tempo te sale.</li>
        <li><b>Entrenas</b> un rato de oído, acordes o ritmo. Lo que te cuesta vuelve antes.</li>
        <li><b>Disfrutas</b> improvisando sobre una banda que no se cansa.</li>
      </ol>
    </section>

    <section class="band path"><div class="wrap">
      <h2>De no saber dónde está Do a crear tu propia música</h2>
      <p class="lead">Cada nivel trae una sola idea nueva y termina en una pieza que se queda en tu repertorio.</p>
      <div class="four">{BLOCKS.map((b, i) => <div key={i}><h3>{b.title}</h3><ol start={LEVELS.find(l => l.block === i)!.n}>{LEVELS.filter(l => l.block === i).map(l => <li key={l.n}>{l.piece}</li>)}</ol></div>)}</div>
    </div></section>

    <section class="wrap feat">
      <div><h2>Tú pones una mano; la app, la otra</h2><p>Elige qué tocas, baja la velocidad, repite solo los dos acordes que se te atascan y enciende la batería cuando ya te salga.</p></div>
      <div><h2>Una jam que explica lo que suena</h2><p>{STYLES.length} estilos, de la balada a la bossa, que cambian de patrón solos y te dicen qué hace cada mano. O crea la tuya y guárdala.</p></div>
      <div><h2>Chuletas para el atril</h2><p>Una por progresión: los acordes, los patrones básicos, los adornos y cómo irlos turnando. Se pueden imprimir.</p></div>
      <div><h2>Teoría que se oye</h2><p>{CHAPTERS.length} capítulos con ejemplos que suenan, {PATTERNS.length} patrones para acompañar y un explorador con cualquier acorde en cualquier posición.</p></div>
    </section>

    <section class="wrap faq">
      <h2>Antes de empezar</h2>
      <details><summary>¿Necesito saber algo?</summary><p>No. El primer nivel empieza en las teclas negras, donde nada suena mal. Si ya tocas, puedes entrar directamente en el nivel que quieras.</p></details>
      <details><summary>¿Qué piano hace falta?</summary><p>Cualquiera: acústico, digital o un teclado de 49 teclas o más. No hay que conectar nada. Si hoy no tienes uno a mano, puedes tocar en la pantalla o con las letras del ordenador.</p></details>
      <details><summary>¿Por qué se llama Pianoodle?</summary><p>Por piano y <i lang="en">noodle</i>, que es fideo en inglés y también, entre músicos, tocar lo que te sale sin pensar en una canción. Se dice «pianúdel».</p></details>
      <details><summary>¿Aprenderé canciones?</summary><p>No nota a nota. Aprenderás las progresiones con las que están hechas cientos de ellas y muchas maneras de tocarlas, para improvisar encima, acompañar a alguien o componer.</p></details>
      <details><summary>¿Leeré partituras?</summary><p>No es el camino de esta app. Aquí se toca con acordes, patrones y oído, como en una banda. Si más adelante quieres leer, llegarás entendiendo la música.</p></details>
      <details><summary>¿La app escucha lo que toco?</summary><p>No usa el micrófono. Tú decides cuándo un paso está listo, con un objetivo concreto en cada uno. En los juegos de acordes, oído y ritmo sí te corrige.</p></details>
      <details><summary>¿Funciona sin conexión?</summary><p>Sí. Después de la primera visita se puede usar sin internet, y también instalar en el móvil, la tablet o el ordenador.</p></details>
      <details><summary>¿Qué pasa con mis datos?</summary><p>Se quedan en tu navegador. No hay cuentas, anuncios ni analítica. Puedes pasar tu progreso a otro dispositivo con un código.</p></details>
    </section>
    <section class="band last"><div class="wrap"><h2>Tu primera improvisación, en cinco minutos</h2>{again}</div></section>
    <footer class="wrap foot"><span>Pianoodle</span><a href="#ajustes">Privacidad y créditos</a></footer>
  </div>;
}
/** Un fideo que dibuja las teclas: piano + noodle, improvisar por gusto. */
export const Logo = () => <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><rect width="40" height="40" rx="9" fill="#c8102e" /><path d="M9 11v13.500a5.500 5.500 0 0 0 11 0v-9a5.500 5.500 0 0 1 11 0V29" fill="none" stroke="#ffc629" stroke-width="6" stroke-linecap="round" /></svg>;
