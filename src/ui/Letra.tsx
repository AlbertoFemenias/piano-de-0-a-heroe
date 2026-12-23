/** La letra con sus acordes encima, como en una hoja de cancionero. Mientras suena, ilumina el acorde en curso. */
import { useEffect, useRef } from 'preact/hooks';
import type { Player } from '../audio/player';
import { inLetters } from '../music/theory';

export function Hoja({ lines, at = -1 }: { lines: [string, string][]; at?: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = box.current, e = b?.querySelector<HTMLElement>('[aria-current]');
    if (b && e) b.scrollTo({ top: Math.max(0, e.offsetTop - b.clientHeight / 2 + e.offsetHeight / 2), behavior: 'smooth' });
  }, [at]);
  return <div class="hoja" ref={box}>{lines.map(([c, t], i) => <p key={i} aria-current={i === at ? 'true' : undefined}><b>{c}</b><span>{t}</span></p>)}</div>;
}
export function Letra({ player }: { player: Player }) {
  const seq = player.seq, now = Math.max(0, player.chord.value), si = seq.chords[now].si;
  const part = seq.chords.map((c, i) => ({ c, i })).filter(x => x.c.si === si);
  return <Hoja lines={part.map(x => [player.cfg.letters ? inLetters(x.c.name) : x.c.name, x.c.ly || ''])} at={player.chord.value < 0 ? -1 : part.findIndex(x => x.i === now)} />;
}
