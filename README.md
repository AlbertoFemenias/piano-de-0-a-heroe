# Pianoodle

https://albertofemenias.github.io/pianoodle/

App web en español para aprender a improvisar y acompañar al piano, sin partituras: una ruta de 26 niveles, chuletas para el atril, una sesión distinta cada día, una jam que explica lo que suena, juegos de oído, acordes y ritmo, y una biblioteca de teoría que se oye.

No necesita cuentas ni servidor. El progreso se guarda en el navegador, funciona sin conexión y se puede instalar.

> Esta es la versión 2, rehecha desde cero. El prototipo está en el historial de `main` (`bc88c9d`).

## Empezar

```sh
npm install
npm run dev        # desarrollo
npm test           # pruebas de música, contenido y estado
npm run build      # comprueba tipos, compila en dist/ y genera el modo sin conexión
npm run preview    # sirve dist/ en http://localhost:4173
npm run e2e        # recorre la app entera en Chrome (con preview en marcha)
```

`dist/` es un sitio estático con rutas relativas: vale para GitHub Pages, un dominio propio o una subcarpeta.

## Cómo está hecho

TypeScript, Preact con signals y Vite. En producción solo viajan Preact y el código de la app.

| Carpeta | Qué hay |
|---|---|
| `src/music` | Teoría, patrones, progresiones y secuencias. Funciones puras, sin DOM ni audio. |
| `src/audio` | Piano por muestras en dos intensidades, piano eléctrico, batería, y el reproductor. |
| `src/content` | Los textos y la música en JSON, con sus tipos. Aquí se edita la ruta. |
| `src/state` | Progreso, sesión de hoy, lógica de los juegos y repaso espaciado. |
| `src/ui` | Escenario (rollo y teclado), controles, textos y navegación. |
| `src/views` | Las pantallas. |
| `tests`, `e2e` | Pruebas unitarias y de extremo a extremo. |

### Reglas que conviene respetar

- **El `id` de cada paso no se cambia nunca**: es la clave con la que cada persona guarda su progreso.
- **El último paso de un nivel es una pieza.** Una prueba lo comprueba.
- **Nada se usa antes de explicarse.** Los números romanos no se ven hasta el nivel que los explica. Como mucho, dos pasos seguidos sin tocar.
- El estado se guarda en `localStorage`, en `piano-heroe.v2` (el nombre anterior de la app: no se cambia para no perder el progreso de nadie). `normalize()` completa los campos que falten y `fromLegacy()` trae el progreso del prototipo.

- **En los textos, el número de un nivel se escribe `{n:id-de-un-paso}`** y se calcula solo.
- Al cambiar el orden de la ruta, sube `ROUTE` en `store.ts`.

### Añadir un vídeo

Una ficha más en `src/content/videos.json`: `yt` es lo que va detrás de `v=` en la dirección, `ready` el paso desde el que se sigue bien y `steps` los pasos donde se practica. Esos pasos enlazan solos con el vídeo.

### Añadir una pieza

En `src/content/pieces.ts`: sus acordes, el paso donde se aprenden y sus partes. Qué técnicas pide cada parte se deduce de los patrones que usa.

### El reproductor

Las notas de una vuelta se calculan de una vez, con una semilla, y de ahí beben el sonido y el dibujo. `tick()` programa el audio con antelación en el reloj de Web Audio; `position()` descuenta la latencia de salida para que la nota llegue al teclado cuando se oye.

### El juego de ritmo

`checkRhythm()` resta el retraso constante entre golpes y patrón (el del altavoz y la pantalla) y mide solo la regularidad.

## Publicar en GitHub Pages

La web se sirve desde la carpeta `docs/` de la rama `producto` (Settings → Pages → Deploy from a branch). Para publicar cambios:

```sh
npm test && npm run publish-web   # compila y copia el resultado en docs/
git add -A && git commit && git push
```

## Créditos

- Piano: [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3), de Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), recortado y recodificado.
- Letra: [Gabarito](https://github.com/naipefoundry/gabarito) y [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), licencia OFL.
- Varios patrones y las piezas de los niveles «Los mismos acordes, otra música», «La izquierda en quintas», «Más adornos», «Acordes de paso» y «Tresillos y rebotes» parten de lecciones de Birds Piano Academy, enlazadas en la Biblioteca.
