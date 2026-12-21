/** Tres preguntas para saber por dónde empezar. */
import { useSignal } from '@preact/signals';
import { LEVELS, pieceOf } from '../content';
import { state, update } from '../state/store';
import { go } from '../ui/router';
import { Logo } from './Home';

const FROM: [number, string, string][] = [
  [1, 'Empiezo de cero', 'Nunca he tocado o no me acuerdo de nada'],
  [3, 'Sé dónde están las notas', 'Me sitúo en el teclado y toco alguna melodía'],
  [6, 'Toco algunos acordes', 'Do, Fa, Sol, La menor… con las dos manos, despacio'],
  [8, 'Me defiendo', 'Cambio de acorde con inversiones y quiero sonar mejor']
];
export function Welcome() {
  const step = useSignal(0), level = useSignal(1);
  const finish = (goal: number) => {
    // Quien entra más adelante parte del final del nivel anterior; los niveles saltados quedan por hacer.
    update(s => ({ started: true, goal, last: level.value > 1 && !Object.keys(s.done).length ? pieceOf(LEVELS[level.value - 2]).id : s.last }));
    go('hoy');
  };
  return <section class="welcome band"><div class="wrap">
    <p class="mark"><Logo /> Piano de 0 a héroe</p>
    {step.value === 0 && <><h1>¿Cuánto has tocado?</h1><p class="lead">Solo sirve para elegir por dónde entras. Podrás moverte por toda la ruta.</p>
      <ul class="pickone">{FROM.map(([n, t, d]) => <li key={n}><button onClick={() => { level.value = n; step.value = 1 }}><b>{t}</b><span>{d}</span></button></li>)}</ul></>}
    {step.value === 1 && <><h1>Cómo se usa</h1>
      <div class="legend"><div><i class="r" /><p><b>Amarillo es la mano derecha.</b> <b class="l">Azul, la izquierda.</b> Las notas caen por el rollo y suenan cuando llegan al teclado.</p></div>
        <div><i class="g" /><p><b>Primero escucha, luego toca.</b> En «Yo toco» eliges tu mano: la app deja de tocarla y la deja encendida para ti.</p></div>
        <div><i class="o" /><p><b>Tú decides cuándo está.</b> Cada paso tiene un objetivo. Cuando te salga, pulsa «Lo tengo».</p></div></div>
      <div class="row"><button class="btn sun big" onClick={() => { step.value = 2 }}>Entendido</button><button class="btn ghost big" onClick={() => { step.value = 0 }}>Atrás</button></div></>}
    {step.value === 2 && <><h1>¿Cuánto rato al día?</h1><p class="lead">Mejor poco y a menudo. Se puede cambiar en Ajustes.</p>
      <ul class="pickone">{([[10, '10 minutos', 'Un paso nuevo y a otra cosa'], [15, '15 minutos', 'Calentar, dos pasos y un juego'], [25, '25 minutos', 'Una sesión completa, con tiempo para improvisar']] as const).map(([n, t, d]) => <li key={n}><button onClick={() => finish(n)}><b>{t}</b><span>{d}</span></button></li>)}</ul>
      <button class="btn ghost" onClick={() => { step.value = 1 }}>Atrás</button></>}
    {state.value.started && step.value === 0 && <p><a href="#hoy">Volver sin cambiar nada</a></p>}
  </div></section>;
}
