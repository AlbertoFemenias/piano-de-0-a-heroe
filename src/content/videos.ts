/** Vídeos de YouTube recomendados. Para añadir uno basta con una ficha más en videos.json. */
import raw from './videos.json';
export interface Video {
  /** Identificador de YouTube: lo que va detrás de «v=» o de «youtu.be/». */
  yt: string; title: string; original: string; author: string; lang: string; about: string; learn: string[];
  /** Paso a partir del cual se sigue bien. */ ready: string;
  /** Pasos de la ruta donde se practica lo que enseña. */ steps: string[];
  pattern?: string; piece?: string;
}
export const VIDEOS = raw as Video[];
export const videoUrl = (v: Video) => `https://www.youtube.com/watch?v=${v.yt}`;
/** El vídeo que acompaña a un paso, si lo hay. */
export const videoFor = (step: string) => VIDEOS.find(v => v.steps.includes(step)) || VIDEOS.find(v => v.ready === step);
