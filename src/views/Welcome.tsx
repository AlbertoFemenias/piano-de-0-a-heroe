/** Lo justo para empezar, en una pantalla. */
import { LEVELS } from '../content';
import { state, update } from '../state/store';
import { go } from '../ui/router';
import { Logo } from './Home';

export function Welcome() {
  const start = (r: string) => { update(() => ({ started: true })); go(r) };
  return <section class="welcome band"><div class="wrap">
    <p class="mark"><Logo /> Pianoodle</p>
    <h1>Así funciona</h1>
    <div class="legend"><div><i class="r" /><p><b>Amarillo es la mano derecha y azul, la izquierda.</b> Las notas caen y suenan al llegar al teclado. El punto rojo marca el Do central, para que te sitúes.</p></div>
      <div><i class="g" /><p><b>Primero escucha, luego toca.</b> En «Yo toco» eliges tu mano: la app deja de tocarla y te la deja a ti.</p></div>
      <div><i class="o" /><p><b>A tu ritmo.</b> Empieza despacio y sube la velocidad. Después di si te sale, casi o todavía no: se guarda tu tempo y lo que se resista vuelve otro día.</p></div></div>
    <div class="row"><button class="btn sun big" onClick={() => start('paso-' + LEVELS[0].steps[0].id)}>Empezar a tocar</button>
      <button class="btn ghost big" onClick={() => start('ruta')}>Ya toco: elegir nivel</button></div>
    {state.value.started && <p><a href="#hoy">Volver a Hoy</a></p>}
  </div></section>;
}
