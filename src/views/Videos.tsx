/** Vídeos: lecciones de YouTube, cada una enlazada con los pasos donde se practica. */
import { useSignal } from '@preact/signals';
import { PATTERNS, stepById } from '../content';
import { pieceById } from '../content/pieces';
import { VIDEOS, videoUrl, type Video } from '../content/videos';
import { currentLevel } from '../state/session';
import { state } from '../state/store';
import { Icon } from '../ui/icons';

/** Dentro de otro marco YouTube no carga: ahí solo se ofrece el enlace. */
const embeds = (() => { try { return window.top === window } catch { return false } })();

function Card({ v }: { v: Video }) {
  const open = useSignal(false), pic = useSignal(true), s = state.value, lv = stepById(v.ready)!.level.n, hecho = v.steps.filter(x => s.done[x]).length;
  const next = v.steps.find(x => !s.done[x]) || v.steps[0], pat = PATTERNS.find(p => p.id === v.pattern), piece = v.piece ? pieceById(v.piece) : undefined;
  const face = <>{pic.value && <img src={`https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg`} alt="" loading="lazy" onError={() => { pic.value = false }} />}<span class="play"><Icon n="play" s={26} /></span></>;
  return <li id={'v-' + v.yt}>
    <div class="screen">{open.value ? <iframe src={`https://www.youtube-nocookie.com/embed/${v.yt}?autoplay=1&rel=0`} title={v.original} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowFullScreen />
      : embeds ? <button aria-label={`Ver aquí: ${v.title}`} onClick={() => { open.value = true }}>{face}</button> : <a aria-label={`Ver en YouTube: ${v.title}`} href={videoUrl(v)} target="_blank" rel="noopener">{face}</a>}</div>
    <div class="about">
      <h2>{v.title}</h2>
      <p class="mute">«{v.original}», de {v.author}. En {v.lang}. <a href={videoUrl(v)} target="_blank" rel="noopener">Abrir en YouTube</a></p>
      <p>{v.about}</p>
      <ul class="items">{v.learn.map(t => <li key={t}>{t}</li>)}</ul>
      <p><b>{currentLevel(s) >= lv ? 'Ya estás listo para seguirlo.' : `Se sigue bien desde el nivel ${lv}.`}</b>{v.steps.length > 0 && ` Has practicado ${hecho} de sus ${v.steps.length} pasos.`}</p>
      <div class="row">{v.steps.length > 0 && <a class="btn small" href={'#paso-' + next}>Practicarlo: {stepById(next)!.step.title}</a>}
        {pat && <a class="btn small alt" href={'#patron-' + pat.id}>{v.steps.length ? 'Todo en una ficha' : 'Practicarlo paso a paso'}</a>}
        {piece && <a class="btn small alt" href={'#pieza-' + piece.id}>Pieza: {piece.title}</a>}</div>
    </div>
  </li>;
}
export const Videos = () => <div class="page wide">
  <h1>Vídeos</h1>
  <p class="lead">Lecciones de YouTube que merecen la pena. Mira cómo lo toca otra persona y luego practícalo aquí, a tu velocidad.</p>
  <ul class="videos">{VIDEOS.map(v => <Card key={v.yt} v={v} />)}</ul>
</div>;
