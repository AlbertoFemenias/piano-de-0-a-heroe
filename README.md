# Piano de 0 a héroe 🎹

Una web para aprender piano **tocando**, pensada para quien ya conoce las notas y algunos acordes y quiere divertirse improvisando: progresiones, inversiones, patrones de acompañamiento, rellenos y adornos. Todo con nomenclatura española (Do, Re, Mi…).

**Pruébala:** https://albertofemenias.github.io/piano-de-0-a-heroe/

## Qué tiene

- **Ruta**: diecisiete niveles cortos en cuatro bloques (los cimientos; acordes como un pianista; estilo, blues e improvisación; suena a pianista). Cada nivel introduce una sola idea nueva: tocas, entiendes por qué, superas un reto y terminas con una pieza nueva para tu repertorio.
- **Trucos**: patrones y adornos sueltos para repasar, y las **lecciones en vídeo** en las que se basa parte de la ruta, cada una con su versión para practicar paso a paso.
- **Teoría**: doce capítulos para leer en orden (del teclado y las distancias hasta las progresiones, el acompañamiento y la improvisación), con ejemplos que suenan sobre un teclado; un glosario de unos cincuenta términos con buscador; y el explorador de acordes e inversiones. Cada paso de la ruta enlaza con su capítulo.
- **Jam automática**: música de fondo que va pasando por estilos (balada, ambiente, lo-fi, rock, boogie, rumba, jazz…). Cada estilo cambia de patrones, rellenos y colores por partes, y la app explica en todo momento qué está tocando cada mano.
- **Crea tu jam**: la máquina de acompañamiento para elegir progresión, tonalidad, patrones de cada mano, rellenos y tempo, con puntos de partida que ya suenan bien.
- **Práctica**: juegos de oído y de construcción de acordes, con niveles y rachas.
- **Ajustes**: sonido (piano de cola grabado, piano eléctrico o sintetizado), volumen, reverberación, teclado seguido o separado, teclado MIDI, y borrar o pasar tu progreso a otro dispositivo.

Además:

- **Teclado MIDI**: conecta tu piano digital por USB (probado pensando en un Casio CT-S1) y verás en morado lo que tocas; en Práctica, tocas el acorde y se comprueba solo. También puedes hacer que lo que toca la app suene en tu teclado. Funciona en Chrome y Edge (ordenador y Android); en iPhone no hay Web MIDI.
- **Teclado del ordenador**: sin piano a mano, A S D F… son las teclas blancas y W E T Y U las negras.
- **Instalable y sin conexión**: se puede añadir a la pantalla de inicio y, tras la primera visita, funciona sin red.

El teclado muestra el pedal (cuándo pisarlo y cambiarlo) y el progreso se guarda en el navegador (localStorage); no hay cuentas ni servidor. Para seguir en otro dispositivo, Ajustes da un código que se copia en uno y se pega en el otro.

## Lecciones en vídeo

Las explicaciones de la app son propias. Estos son los vídeos que inspiraron parte del contenido, todos de [Birds Piano Academy](https://www.youtube.com/@BirdsPianoAcademy):

| Vídeo | En la app |
| --- | --- |
| [Learn This Relaxing Ambient Piano Pattern in 8 Minutes](https://www.youtube.com/watch?v=PC7SJbtTyOA) | Curso «Tu primera pieza ambiental» (niveles 4 y 12) |
| [How to Add Fills, Runs and Embellishments to Chords](https://www.youtube.com/watch?v=Gcht0ISD2mw) | Curso «Do–Lam–Fa–Sol con adornos» (niveles 3, 14 y 15) |
| [Play This & People Will Think You've Been Playing for Years](https://www.youtube.com/watch?v=vqYyMB7LCQ4) | Truco «La onda» (desde el nivel 8) |

## Cómo funciona

Es un único `index.html` sin dependencias ni proceso de compilación: HTML, CSS y JavaScript a mano, con Web Audio y Web MIDI. Junto a él:

- `audio/`: 20 muestras de piano (una cada tres semitonos) que se cargan al sonar la primera nota.
- `fonts/`: Fraunces e Inter, servidas desde aquí (sin Google Fonts).
- `img/`, `manifest.webmanifest` y `sw.js`: iconos, instalación y funcionamiento sin conexión. Si cambias fuentes, iconos o muestras, sube `VERSION` en `sw.js`.
- `spec.md` y `spec/contenido.json`: la especificación completa del producto y todo su contenido exportado, por si quieres rehacerla o ampliarla.

Para probarla en local, sírvela con un servidor (por ejemplo `python3 -m http.server`), porque el navegador no carga las muestras abriendo el archivo directamente; sin ellas suena el piano sintetizado.

## Créditos

- Fuentes: [Fraunces](https://github.com/undercasetype/Fraunces) e [Inter](https://rsms.me/inter/), licencia SIL Open Font License 1.1.
- Piano de cola: [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) de Alexander Holm, licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Muestras recortadas y convertidas a MP3 mono.

La web se publica con GitHub Pages desde la rama `main`.
