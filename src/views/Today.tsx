/** Hoy: la sesión del día, la semana y tus piezas. */
import { PIECES, progressOf } from '../content/pieces';
import { sessionFor, type SessionItem } from '../state/session';
import { addDays, dayNow, state, streakOf } from '../state/store';
import { ALL_STEPS } from '../content';
import { Icon } from '../ui/icons';
import { LevelRow } from '../ui/levels';
import { InstallNote } from '../ui/install';
import { go } from '../ui/router';
import { PieceRow } from './Pieces';

const ROLE: Record<SessionItem['role'], string> = { warmup: 'Calentar', new: 'Aprender', review: 'Repasar', train: 'Entrenar', free: 'Disfrutar' };
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function Today() {
  const s = state.value, day = dayNow.value, items = sessionFor(s, day), did = s.session.date === day ? s.session.ids : [];
  const next = items.find(i => !did.includes(i.id));
  const streak = streakOf(s.days, day), total = Object.keys(s.done).length;
  // Primero las que tienen partes abiertas por aprender; después, las que ya salen.
  const mine = PIECES.map(p => progressOf(s, p)).filter(x => x.open).sort((a, b) => Number(a.done === a.total) - Number(b.done === b.total) || (s.pieces[b.piece.id] || '').localeCompare(s.pieces[a.piece.id] || ''));
  const nowD = new Date(), monday = addDays(day, -((nowD.getDay() + 6) % 7)), week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const most = Math.max(15, ...week.map(d => (s.days[d] || 0) / 60));
  const mins = Math.round((s.days[day] || 0) / 60);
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
    <InstallNote />
    <section class="wrap">
      <h2>Tus piezas</h2>
      {mine.length ? <><ul class="rep">{mine.slice(0, 4).map(x => <PieceRow key={x.piece.id} x={x} />)}</ul><p><a href="#piezas">Ver todas las piezas</a></p></>
        : <p>Las piezas se aprenden por partes y se van abriendo con lo que sabes. La primera, en el nivel 1. <a href="#piezas">Verlas todas</a></p>}
    </section>
  </div>;
}
