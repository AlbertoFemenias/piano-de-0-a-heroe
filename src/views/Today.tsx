/** Hoy: la sesión del día, la semana y el repertorio. */
import { LEVELS, pieceOf } from '../content';
import { repertoire, sessionFor, type SessionItem } from '../state/session';
import { addDays, state, streakOf, today } from '../state/store';
import { ALL_STEPS } from '../content';
import { Icon } from '../ui/icons';
import { LevelRow } from '../ui/levels';
import { go } from '../ui/router';

const ROLE: Record<SessionItem['role'], string> = { warmup: 'Calentar', new: 'Aprender', train: 'Entrenar', free: 'Disfrutar' };
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function Today() {
  const s = state.value, day = today(), items = sessionFor(s, day), did = s.session.date === day ? s.session.ids : [];
  const next = items.find(i => !did.includes(i.id));
  const streak = streakOf(s.days, day), total = Object.keys(s.done).length, pieces = repertoire(s);
  const nowD = new Date(), monday = addDays(day, -((nowD.getDay() + 6) % 7)), week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const most = Math.max(15, ...week.map(d => (s.days[d] || 0) / 60));
  const mins = Math.round((s.days[day] || 0) / 60);
  const tempo = (l: (typeof LEVELS)[number]) => { const t = s.tempos[pieceOf(l).id], f = pieceOf(l).music?.bpm; return t && f ? `${t.last} de ${f} ppm` : `Nivel ${l.n}` };
  return <div class="today">
    <section class="band">
      <div class="wrap">
        <h1>{next ? 'Tu sesión de hoy' : 'Sesión terminada'}</h1>
        <p class="lead">{next ? did.length ? 'Vas bien. Sigue cuando quieras, a tu ritmo.' : 'Ten el piano delante y empieza. Para cuando quieras: aquí te espera.' : 'Ya has hecho lo de hoy. Lo que toques ahora es puro gusto.'}</p>
        <div class="row">{next ? <button class="btn sun big" onClick={() => go(next.route)}><Icon n="play" s={20} /> {did.length ? 'Seguir' : 'Empezar'}</button>
          : <><button class="btn sun big" onClick={() => go('jam')}>Abrir el Jam</button><button class="btn ghost big" onClick={() => go('ruta')}>Seguir con la ruta</button></>}</div>
        <ol class="session">{items.map(i => { const ok = did.includes(i.id); return <li key={i.id} data-done={ok} data-next={i === next}>
          <a href={'#' + i.route}>
            <span class="hole">{ok && <Icon n="check" s={18} />}</span>
            <span class="what"><small>{ROLE[i.role]}</small><b>{i.title}</b><span>{i.reason}</span></span>
          </a></li> })}</ol>
      </div>
    </section>
    <div class="wrap two">
      <section>
        <h2>Esta semana</h2>
        <div class="week">{week.map((d, i) => { const m = (s.days[d] || 0) / 60, has = s.days[d] != null; return <div key={d} data-today={d === day}>
          <span class="col"><i data-on={has} style={`height:${has ? Math.max(14, Math.min(100, m / most * 100)) : 0}%`} /></span>
          <span aria-hidden="true">{'LMXJVSD'[i]}</span><span class="sr">{DAYS[(i + 1) % 7]}: {has ? `${Math.max(1, Math.round(m))} minutos` : 'sin práctica'}</span></div> })}</div>
        <p>{mins > 0 ? `Hoy llevas ${mins} ${mins === 1 ? 'minuto' : 'minutos'}. ` : ''}{streak > 1 ? `Has tocado ${streak} días seguidos.` : streak === 1 ? 'Has empezado una racha: vuelve mañana.' : 'Diez minutos al día rinden más que una hora el domingo.'}</p>
      </section>
      <section>
        <h2>Tu recorrido</h2>
        <p class="count"><b>{total}</b> de {ALL_STEPS.length} pasos</p>
        <LevelRow />
        <p>Pulsa un número para ir a ese nivel o repasarlo.</p>
      </section>
    </div>
    <section class="wrap">
      <h2>Tu repertorio</h2>
      {pieces.length ? <ul class="rep">{pieces.map(l => <li key={l.n}><a href={'#pieza-' + pieceOf(l).id}><Icon n="play" s={18} /><b>{l.piece}</b><span>{tempo(l)}</span></a></li>)}</ul>
        : <p>Cada nivel termina en una pieza, y se queda aquí para que la toques cuando quieras. La primera: {LEVELS[0].piece.toLowerCase()}.</p>}
    </section>
  </div>;
}
