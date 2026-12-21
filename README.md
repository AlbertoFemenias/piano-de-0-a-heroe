# Piano de 0 a héroe 🎹

Una web para aprender piano **tocando**, pensada para quien ya conoce las notas y algunos acordes y quiere divertirse improvisando: progresiones, inversiones, patrones de acompañamiento, rellenos y adornos. Todo con nomenclatura española (Do, Re, Mi…).

**Pruébala:** https://albertofemenias.github.io/piano-de-0-a-heroe/

## Qué tiene

- **Ruta**: diez niveles cortos. En cada uno tocas, entiendes un poco de teoría, superas un reto y terminas con una pieza nueva para tu repertorio.
- **Trucos**: patrones y adornos sueltos para repasar, y las **lecciones en vídeo** en las que se basa parte de la ruta, cada una con su versión para practicar paso a paso.
- **Acordes**: explorador de acordes e inversiones sobre un teclado.
- **Jam**: una máquina de acompañamiento con progresiones, patrones de mano izquierda y derecha, rellenos y tempo.
- **Práctica**: juegos de oído y de construcción de acordes, con niveles y rachas.

El progreso se guarda en el navegador (localStorage); no hay cuentas ni servidor.

## Lecciones en vídeo

Las explicaciones de la app son propias. Estos son los vídeos que inspiraron parte del contenido, todos de [Birds Piano Academy](https://www.youtube.com/@BirdsPianoAcademy):

| Vídeo | En la app |
| --- | --- |
| [Learn This Relaxing Ambient Piano Pattern in 8 Minutes](https://www.youtube.com/watch?v=PC7SJbtTyOA) | Curso «Tu primera pieza ambiental» (niveles 2 y 7) |
| [How to Add Fills, Runs and Embellishments to Chords](https://www.youtube.com/watch?v=Gcht0ISD2mw) | Curso «Do–Lam–Fa–Sol con adornos» (niveles 6 y 9) |
| [Play This & People Will Think You've Been Playing for Years](https://www.youtube.com/watch?v=vqYyMB7LCQ4) | Truco «La onda» (desde el nivel 5) |

## Cómo funciona

Es un único `index.html` sin dependencias ni proceso de compilación: HTML, CSS y JavaScript a mano, con un sintetizador de piano hecho con Web Audio. Para usarla en local basta con abrir el archivo en el navegador.

La web se publica con GitHub Pages desde la rama `main`.
