import type { GameId, GameLevel } from '../content';
import { GAMES, LEVEL_NAMES } from '../state/games';
import { GAME_TITLES } from '../state/session';
import { state, dayNow } from '../state/store';
import { Icon } from '../ui/icons';
import { leave } from '../ui/router';
import { Game } from './Game';
import { Missing } from './Step';

export function Train() {
  const s = state.value, due = Object.values(s.items).filter(i => i.box === 0 || i.due <= dayNow.value).length;
  return <div class="page wide">
    <h1>Entrenar</h1>
    <p class="lead">Rondas de ocho preguntas, unos dos minutos. {due > 0 ? `Tienes ${due} ${due === 1 ? 'cosa pendiente' : 'cosas pendientes'} de repaso: saldrán primero.` : 'La app recuerda lo que te cuesta y te lo pregunta más.'}</p>
    <ul class="games">{(Object.keys(GAMES) as GameId[]).map(g => <li key={g}>
      <h2>{GAME_TITLES[g]}</h2><p>{GAMES[g].desc}</p>
      <div class="lv">{(Object.entries(GAMES[g].levels) as [GameLevel, string][]).map(([l, d]) => { const r = s.scores[`${g}.${l}`]; return <a key={l} href={`#juego-${g}-${l}`}>
        <b>{LEVEL_NAMES[l]}</b><span>{d}</span><small>{r ? `${Math.round(r.ok / r.total * 100)} % de aciertos, mejor racha ${r.best}` : 'Sin jugar'}</small></a> })}</div>
    </li>)}</ul>
  </div>;
}
export function GameView({ id }: { id: string }) {
  const [g, l] = id.split('-') as [GameId, GameLevel];
  if (!GAMES[g]?.levels[l]) return <Missing />;
  return <article class="step solo" data-kind="quiz">
    <header class="bar"><button class="ic" aria-label="Salir del juego" onClick={() => leave('entrenar')}><Icon n="close" /></button><p class="where">{GAME_TITLES[g]}, {LEVEL_NAMES[l].toLowerCase()}</p></header>
    <div class="field quizfield"><Game key={id} game={g} level={l} target={{ kind: 'round', n: 8 }} /></div>
  </article>;
}
