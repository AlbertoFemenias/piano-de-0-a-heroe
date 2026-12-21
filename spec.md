# Piano de 0 a héroe: especificación del producto

Este documento describe la app tal como está publicada en https://albertofemenias.github.io/piano-de-0-a-heroe/ con el detalle suficiente para rehacerla desde cero, con el mismo comportamiento, contenido y aspecto, o para mejorarla sin perder lo que funciona.

**Cómo usarlo**

- Las secciones 1 a 13 son la especificación: qué hace la app, cómo se ve y por qué.
- Los anexos A a F son el contenido. Se generan a partir de los datos de la app.
- El anexo G es el código de referencia de los patrones de acompañamiento.
- `spec/contenido.json` tiene el contenido completo exportado de la app: textos de cada paso y capítulo (HTML), glosario, estilos, progresiones y trucos. Es la fuente de verdad del contenido. Una reconstrucción debería cargarlo tal cual en lugar de reescribirlo.
- `index.html` es la implementación de referencia. Ante cualquier duda de comportamiento, manda lo que hace `index.html`.

**Convenciones**

- MIDI 60 es el Do central (C4).
- «ppm» son pulsos por minuto.
- Las claves entre comillas invertidas (`así`) son identificadores del código o de los datos.

---

## 1. Producto

### 1.1 Qué es

Una web para aprender piano **tocando**. La persona tiene su piano o teclado delante y la app hace de profesor y de banda: le enseña qué tocar sobre un teclado en pantalla, lo hace sonar, le explica por qué funciona y le acompaña mientras toca.

El recorrido principal es una ruta de 17 niveles en 4 bloques. Cada nivel acaba en una pieza que pasa al repertorio de la persona.

Alrededor de la ruta hay cinco zonas:

- **Trucos:** patrones y cursos sueltos.
- **Teoría:** capítulos, glosario y un explorador de acordes.
- **Jam:** música que suena sola explicando qué hace cada mano, y una máquina de acompañamiento configurable.
- **Práctica:** juegos de acordes y de oído.
- **Ajustes.**

### 1.2 Para quién

- Adultos que ya conocen las notas, tocan canciones sencillas y saben algún acorde en estado fundamental.
- Quieren divertirse improvisando y sonar «a pianista» sin pasar por partituras.
- Tienen un piano digital o un teclado en casa, y el móvil o la tablet en el atril. A veces usan el ordenador.
- Hablan español de España. Las notas se llaman Do, Re, Mi, Fa, Sol, La y Si.
- Llegan sin ningún contexto: la web se tiene que entender sola desde el primer nivel.

### 1.3 Principios

1. **Tocar antes que estudiar.** El primer paso es improvisar en las teclas negras. La teoría llega después, para explicar algo que ya ha sonado bien.
2. **Una idea nueva por nivel.** Cada nivel introduce un solo concepto y lo apoya en lo anterior. Nada se usa antes de explicarse; por ejemplo, los números romanos no aparecen hasta el nivel 6.
3. **Escuchar, ver y tocar.** Todo ejemplo suena y se ve en el teclado. Con «Tú: derecha» la app deja de tocar una mano para que la toque la persona.
4. **Siempre suena bien.** Los acompañamientos usan voicings cercanos, pedal donde toca y rellenos con gusto. La música de la app tiene que apetecer.
5. **Pasos cortos.** Cada paso dura de 2 a 10 minutos y tiene un objetivo concreto («Dos vueltas sin parar»). La persona marca «¡Lo tengo!» cuando le sale.
6. **Sin fricción.** No hay cuentas ni servidor. El progreso se guarda en el navegador. Funciona sin conexión y se puede instalar como app.
7. **Voz neutra.** Tuteo, frases cortas, sin referencias personales («el vídeo que me pasaste») ni suposiciones sobre quién lee.

### 1.4 Fuera de alcance

- Partituras en pentagrama.
- Cuentas, sincronización en la nube, rankings.
- Grabar y evaluar el audio de la persona por micrófono.
- Otros idiomas. El producto es en español; la nomenclatura es parte de su identidad.

---

## 2. Vocabulario del producto

| Término | Significado |
|---|---|
| Ruta | El recorrido principal: 17 niveles agrupados en 4 bloques. |
| Bloque | Grupo de niveles con un tema: Los cimientos (1–5), Acordes como un pianista (6–9), Estilo, blues e improvisación (10–13), Suena a pianista (14–17). |
| Nivel | Unidad con un gancho, de 4 a 7 pasos y una pieza final. |
| Paso | Unidad mínima. Tiene una clave estable `k`, un tipo, un texto, un objetivo y, a veces, música, un reto o un enlace al Jam. |
| Tipo de paso | `toca`, `entiende`, `escucha`, `reto`, `pieza` o `jam`. |
| Reto | Paso que se supera consiguiendo N aciertos seguidos en un juego de Práctica. |
| Pieza | Último paso del nivel. Al hacerlo, la pieza entra en «Tu repertorio». |
| Racha | Días seguidos con al menos un paso hecho. |
| Stage | El teclado en pantalla con su leyenda, su indicador de pedal y su botón para separar las manos. |
| Estilo | En la jam automática, un arreglo completo (por ejemplo, Balada pop) hecho de partes. |
| Parte | Sección de un estilo (Intro, A, B, …, Coda) con sus patrones y su número de vueltas. |
| Vuelta | Una pasada completa por la progresión. |
| Patrón | Forma de tocar un acorde con una mano. Hay 21 de izquierda (`LHP`) y 37 de derecha (`RHP`). |
| Relleno | Adorno que se añade al final de un acorde o de una vuelta (cascada, cromático en el bajo…). |
| Color | Variante de los acordes de una progresión: tríadas, séptimas, pop o ambiente. |

---

## 3. Navegación

- **Una sola página.** Las vistas se eligen por el hash: `#ruta` (por defecto), `#trucos`, `#teoria`, `#acordes`, `#jam`, `#practica` y `#ajustes`. `#acordes` es una subvista de Teoría.
- **Barra inferior fija** con seis pestañas: Ruta, Trucos, Teoría, Jam, Práctica y Ajustes. Cada una lleva un icono SVG de trazo y su texto.
  - La pestaña activa va en el color de acento.
  - En pantallas de 900 px o más, las pestañas se agrupan en los 760 px centrales.
  - Respeta `safe-area-inset-bottom`.
- **Cambiar de vista** para todo lo que suene y vuelve arriba.
- **Cabecera de la Ruta** (banda roja):
  - título «Piano de 0 a héroe» y una frase de qué es;
  - «X de 17 niveles · Y de 83 pasos» con barra de progreso;
  - línea de racha: «Toca hoy y empieza tu racha» o «Racha: N días seguidos».
- **Aviso flotante** (toast): sobre la barra inferior, `role=status`, dura 4,2 s.
- **Enlaces internos** con atributos de datos:
  - `data-go`: abre un paso;
  - `data-th`: abre un capítulo de Teoría;
  - `data-thc`: abre un capítulo desde la lista;
  - `data-lvgo`: abre un nivel;
  - `data-ex`: ejemplo que suena (sección 8).

---

## 4. Pantallas

### 4.1 Ruta: inicio

1. **Tarjeta «Cómo funciona»**: se muestra hasta que se pulsa «Entendido, vamos». Se puede volver a abrir desde el pie de la Ruta o desde Ajustes. Tiene cuatro puntos numerados:
   1. Ten tu piano delante. Si es digital con USB, conéctalo en Ajustes. Sin piano, usa las teclas de la pantalla o, en el ordenador, las letras A S D F…
   2. Escucha primero, toca después, con «Tú: derecha».
   3. Colores: azul es la izquierda; amarillo, la derecha.
   4. A tu ritmo: pulsa «¡Lo tengo!»; las dudas se resuelven en Teoría; el progreso se guarda en este navegador.

   Debajo, un aviso: «¿No oyes nada? Sube el volumen y, en el iPhone, quita el modo silencio.»
2. **Tarjeta «Empieza aquí»** (roja): «Nivel N, paso i de n», el título del paso, «Tipo · Nivel» y el botón «Empezar». La regla para elegir el paso:
   - si el último nivel abierto tiene algún paso hecho, su primer paso pendiente que no sea un reto;
   - si no queda ninguno así, su primer paso pendiente, sea del tipo que sea;
   - si el nivel está completo, el primer paso pendiente del primer nivel que tenga alguno.
3. **«Tu ruta»**:
   - una frase sobre los tipos de paso;
   - cada bloque con su encabezado («Bloque N de 4», nombre y descripción);
   - cada nivel en una tarjeta: número grande en serif rojo, título, «Tocarás …», contador «hechos/total» y barra. Los niveles completos se distinguen.
4. **«Tu repertorio»**: las piezas conseguidas, como botones que las hacen sonar, y un hueco discontinuo con la siguiente.
5. **Pie**: enlaces a Teoría, Trucos y Jam, y «¿Cómo funciona la app?».

### 4.2 Ruta: nivel y paso

**Página de nivel**

- «← Tu ruta» y el título «Nivel N · título».
- El gancho, que acaba en negrita con «Al final tocarás …».
- El selector de pasos: círculos numerados; los hechos se marcan.

**Detalle de paso.** Es la misma vista que se usa en Trucos.

- **Stage fijo** arriba (sticky), con la frase «Pulsa los botones del paso para verlos y oírlos aquí.» Encima muestra qué acorde suena y su grado.
- **Tarjeta del paso**:
  - chip de tipo, con su color: toca en rojo, escucha en azul, reto en verde, pieza en amarillo y entiende en tinta;
  - «Paso i de n» y el título;
  - el texto, con botones de ejemplo que suenan;
  - el enlace «Leer más en Teoría: …» si el paso tiene capítulo (`th`);
  - el recuadro «Objetivo: …».
- **Pasos con música** (`cfg`) añaden:
  - «Escuchar» o «Parar», y «Tú: derecha», «Tú: izquierda», «Tú: las dos». La app deja de tocar esa mano y las teclas que te toca tocar se ven con contorno del color de la mano.
  - Velocidad: Lenta (×0,6), Media (×0,8) o Normal (×1).
  - Variantes, si las hay, con su descripción.
  - La tira de la progresión: un acorde por casilla, con su grado romano debajo (desde el nivel 6). La casilla del acorde que suena se resalta.
  - El mapa: qué hace cada mano y el pedal, en texto («Derecha: …», «Izquierda: …», «Pedal: …»). Una derecha que improvisa se describe como «notas de la escala, improvisando».
- **Botón verde** «¡Lo tengo! Siguiente paso». Marca el paso, marca el día de práctica y pasa al siguiente. Al completar un nivel avisa y la pieza entra en el repertorio.
- **Paso `reto`**: «Ir al reto» abre Práctica con su juego y su nivel.
  - Arriba aparece «← Volver al nivel N» con el objetivo y la racha actual: «Reto: 5 aciertos seguidos · racha actual: 2».
  - Al conseguirlo, el paso queda hecho.
  - Si vuelves sin conseguirlo, el paso dice tu mejor racha («4 de 5») y ofrece «Seguir sin el reto».
- **Paso `jam`**: abre «Crea tu jam» con la configuración del paso.

### 4.3 Trucos

1. **Introducción.** Todo lo de aquí aparece también en la Ruta en su momento.
2. **«Aprende una pieza paso a paso»**: dos cursos, cada uno con su progreso y el nivel desde el que tiene sentido («0 de 9 pasos hechos · desde el nivel 4»).
   - «Tu primera pieza ambiental» (9 pasos);
   - «Do–Lam–Fa–Sol con adornos» (10 pasos).
3. **«Patrones para tocar»**: tarjetas sueltas con su etiqueta y su nivel. Abren el mismo detalle de paso.
4. **«Lecciones en vídeo»**: tres tarjetas con:
   - etiqueta «Vídeo en inglés», título y resumen;
   - la lección original y en qué niveles aparece;
   - «Practicar aquí», que abre el curso o truco, y «Ver en YouTube».

El progreso de los cursos y el de la Ruta es el mismo: un paso de la Ruta que remite a un curso (`ref`) cuenta en los dos sitios.

### 4.4 Teoría

**Selector superior:** Capítulos, Glosario o Acordes.

**Capítulos**

- La lista muestra 12 tarjetas: chip «Capítulo N», título, resumen y «Se practica desde el nivel N».
- El capítulo abierto tiene:
  - «← Todos los capítulos», «Capítulo N de 12», el título y una entradilla;
  - un stage fijo propio;
  - el cuerpo en HTML: párrafos, tablas (desplazables en horizontal si no caben) y botones de ejemplo que suenan en ese stage;
  - un pie con el capítulo anterior, el siguiente y «Practícalo: nivel N».
- Se recuerda qué capítulos se han leído.

**Glosario**

- 52 términos.
- Un buscador filtra por término y por definición, sin tener en cuenta acentos ni mayúsculas, y tiene botón para borrar.
- Cada término muestra su definición en dos líneas y un enlace a su capítulo.

**Acordes:** el explorador (4.5).

### 4.5 Explorador de acordes (`#acordes`)

- El nombre del acorde en grande y su descripción («mayor · estado fundamental»).
- Stage.
- Las notas, los saltos de la derecha en semitonos («4 + 3 semitonos») y los intervalos («Do (fundamental) · Mi (3.ª mayor) · Sol (5.ª justa)»).
- «Tocar acorde» y «Arpegio».
- Selectores:
  - fundamental: 12 notas; las negras muestran el doble nombre, Do♯/Re♭;
  - tipo: mayor, menor, disminuido, aumentado, 7, maj7, m7, m7♭5, sus2, sus4, add9 y 6;
  - inversión: fundamental, 1.ª, 2.ª, y 3.ª en acordes de cuatro notas.
- **«Familia de una tonalidad»**: una lista de tonalidades mayores y menores, «Con séptimas», y los siete grados (I Do, ii Rem, …, vii° Si°). Al pulsar un grado se carga ese acorde.

### 4.6 Jam

**Selector:** «Jam automática» o «Crea tu jam». La barra espaciadora arranca y para.

**Jam automática.** Está pensada para dejarla sonando de fondo y entender qué se toca.

- Un carrusel horizontal con los 9 estilos (anexo C), un botón grande «Escuchar»/«Parar» y «Siguiente estilo».
- La tira de acordes de la vuelta, con el acorde actual resaltado, y el stage con el pedal.
- El panel «Ahora suena»: estilo, tonalidad, ppm y progresión, y una tabla con lo que hace en este momento cada elemento: parte, izquierda, derecha, relleno y color.
- «Las partes de este estilo»: lista numerada, con la parte actual resaltada y la explicación de cada una.
- «Al terminar un estilo»: pasar al siguiente (por defecto, recorre los estilos en ciclo) o repetir el mismo.
- «Llevar esta parte a «Crea tu jam»», que copia la configuración de la parte.

**Crea tu jam**

- 9 puntos de partida que suenan al pulsarlos.
- Progresión: lista `PROGS`, o «Mi progresión» con cifrado romano libre y validado.
- Tonalidad, color, voicing (cercano o en estado fundamental).
- Patrón de cada mano.
- Rellenos (varios a la vez) y «en cada acorde o al final de la vuelta».
- Quién toca: las dos manos, la derecha o la izquierda.
- Tempo, metrónomo, cuenta de entrada y «mostrar la escala para improvisar».

### 4.7 Práctica

**Juegos.** Cada uno trae su descripción.

| Juego | Qué pide | Niveles |
|---|---|---|
| Construye | «Toca Fa mayor (Fa) en estado fundamental»: formar el acorde pulsando teclas. | Básico (mayor y menor), Inversiones, Avanzado (más tipos, séptimas) |
| ¿Qué acorde es? | La app marca unas teclas y hay que elegir el acorde entre varias opciones. | Igual |
| Oído | La app toca un acorde sin enseñarlo y hay que decir de qué tipo es. | Básico (mayor y menor), con más tipos en los niveles altos |
| Conducción | Pasar de un acorde (en azul) al siguiente moviendo la derecha lo mínimo. | Sin niveles |

**Botones:** Comprobar, Escuchar, Pista, Solución y Siguiente, o las opciones de respuesta.

**Respuestas**

- La corrección dice qué falta y qué sobra («Te falta: Mi♭. Sobra: Re.») y marca las teclas en verde (bien) y rojo (mal).
- En Conducción dice el movimiento total en semitonos comparado con el mínimo posible.

**Marcadores:** racha, mejor racha y aciertos, por juego y nivel.

**Formas de responder**

- tocar las teclas de la pantalla;
- un teclado MIDI: al soltar todas las teclas, el acorde tocado se comprueba solo y, si es correcto, pasa a la siguiente pregunta a los 1,8 s;
- el teclado del ordenador, con el mismo funcionamiento.

**Retos de la ruta:** ver 4.2.

### 4.8 Ajustes

- **Sonido:** tres instrumentos, cada uno con su descripción.
  - Piano de cola: grabado, el más natural.
  - Piano eléctrico: estilo Rhodes.
  - Piano sintetizado: ligero, sin descargas.

  Debajo, el estado de carga, «Probar el sonido», Volumen (0–100) y Sala (reverberación, 0–60).
- **Teclado:** seguido o con las manos separadas.
- **Tocar desde tu teclado** (sección 10):
  - «Conectar teclado» y el estado de la conexión;
  - dónde suena lo que toca la app: en la app o en tu teclado;
  - «Oír también en la app lo que toco»;
  - «Usar el teclado del ordenador», con su leyenda.
- **Tu progreso:**
  - un resumen: «Llevas X de 83 pasos y has practicado N días»;
  - «Borrar mi progreso», que pide una segunda pulsación en menos de 5 s. Borra pasos, retos, rachas y días; los ajustes y el Jam se quedan;
  - «Pasar tu progreso a otro dispositivo» (sección 9).
- **Ayuda:** «Ver otra vez «Cómo funciona»».
- **Créditos:** las muestras de piano, los vídeos de referencia y el enlace al código.

---

## 5. El teclado en pantalla (Stage)

**Rango**

- Teclado seguido: MIDI 36–83 (C2–B5), 28 teclas blancas.
- Manos separadas: izquierda 36–59 y derecha 60–83.
- Si el contenedor mide menos de 280 px, se usa el modo separado aunque el ajuste diga seguido.

**Geometría**

- Teclas blancas de igual ancho.
- Teclas negras al 62 % de ese ancho, desplazadas −31 % respecto a la división entre blancas.
- Altura: clamp(104 px, 29vw, 150 px).
- Marco oscuro redondeado, con un filete rojo arriba.

**Capas.** Se pintan en este orden; manda la última que defina etiqueta:

| Capa | Para qué | Clase y color |
|---|---|---|
| `sc` | Escala para improvisar | — |
| `tone` | Notas que se muestran (ejemplos, acorde actual) | `r` derecha amarillo `#ffd23f` (negras `#e2a900`); `l` izquierda azul `#3fb2ff` |
| `play` | Lo que está sonando | `r` y `l`; con `g` (contorno interior de 3 px del color de la mano) si te toca a ti |
| `sel` | Selección en Práctica | amarillo |
| `midi` | Lo que tocas en tu teclado o con el del ordenador | `u` morado: blancas `#b9a3ff`, negras `#7650f0` |
| `fb` | Corrección | `ok` verde `#5fd38d`, `bad` rojo `#ff7a70` |

**Etiquetas**

- La tecla encendida muestra el nombre de la nota.
- Cada Do sin etiquetas cerca lleva un «Do» gris de referencia, de tamaño clamp(8 px, 2,3vw, 12 px).
- Cuando dos teclas vecinas tienen etiqueta, se alternan dos alturas de forma fija:
  - en las blancas sube la de índice impar;
  - en las negras suben Re♯ y Sol♯ si hay una vecina etiquetada a ±2 semitonos.

**Repetición.** Cada vez que suena una nota, su tecla se hunde con una animación de 340 ms (WAAPI). Con movimiento reducido solo cambia el brillo.

**Tocar en pantalla.** Al pulsar (`pointerdown`), la tecla suena con intensidad 0,75 y avisa al juego si escucha.

**Barra superior**

- Leyenda: Izquierda (azul), Derecha (amarillo) y Tú (morado). «Tú» solo aparece con un teclado MIDI conectado.
- Botón «Separar manos» o «Teclado seguido».

**Pedal.** Un indicador bajo el teclado con tres estados:

- oculto;
- «hint»: «si tienes pedal, písalo y cámbialo al empezar cada acorde»;
- «on»: «pisado», con un parpadeo de «cambio» de 180 ms en cada acorde.

Los patrones secos (anexo D) no llevan pedal. Con un teclado MIDI, el pedal físico (CC64) se refleja cuando la app no está sonando.

---

## 6. Modelo musical

### 6.1 Nombres

- Notas: Do, Re, Mi, Fa, Sol, La y Si, con ♯ y ♭.
- La ortografía depende de la tonalidad: en Fa mayor es Si♭, no La♯.
- Sin tonalidad, las negras se llaman Do♯, Mi♭, Fa♯, La♭ y Si♭.
- Acordes: Do, Dom, Do7, Domaj7, Dom7, Dom7♭5, Do°, Do+, Dosus2, Dosus4, Doadd9, Do6 y Do5.
- Inversiones: «estado fundamental», «1.ª inversión», «2.ª inversión» y «3.ª inversión».

### 6.2 Cifrado romano

Expresión: `^([b#]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(°|ø|\+)?(maj7|7|sus2|sus4|add9|6|5)?(?:/([357]))?$`

- En mayúscula es mayor; en minúscula, menor.
- Símbolos: `°` disminuido, `ø` semidisminuido, `+` aumentado.
- Un sufijo cambia el tipo: `7` es dominante en mayúscula y m7 en minúscula.
- `b` y `#` alteran el grado.
- `/3`, `/5` y `/7` piden esa nota en el bajo.
- La tonalidad es una tónica (0–11) y un modo (`min`).
- Ejemplos: `I V vi IV`, `vi IV I V`, `i5 bVI5 iv5 V5`, `ii7 V7 Imaj7`.

### 6.3 Voicing

**Derecha**

- Cabe entre MIDI 60 y 82, con centro en 68.
- Los candidatos son las rotaciones del acorde (sus inversiones), apiladas desde 60 o desde 72.
- Se elige el de menor coste. El coste es el movimiento total respecto al acorde anterior más 0,25 × |media − 68|.
- Con voicing `root` va siempre en estado fundamental.

**Bajo:** la nota del acorde entre 38 y 52 más cercana al bajo anterior.

### 6.4 Patrones

Un patrón es una función. Recibe el contexto del acorde (`ctxFor`): bajo `B`, octava `O`, quinta `P5`, tercera `T3`, voicing de la derecha `C`, el acorde y el siguiente. Devuelve eventos `{t, d, notas, vel}`, con el inicio y la duración en pulsos.

Los compases son de 4 pulsos o de 6 (`meter`). El anexo D lista todos los patrones y el anexo G tiene su código.

### 6.5 Rellenos y color

- **Rellenos:** cromático en el bajo, cascada, sus4 que resuelve en 3, nota de adorno, vecino gospel y acorde de paso. Se tocan al final de la vuelta o, con «cada acorde», al final de cada acorde.
- **Colores:**
  - tríadas;
  - séptimas;
  - pop: add9 en los mayores y m7 en los menores;
  - ambiente: add9 abiertos.

### 6.6 Arreglos

- Una configuración puede llevar `arr`, una lista de partes `{lab, lh, rh, n, fl, ev, co}`, y un final `endTok`: acorde largo de cierre.
- El motor expande las partes en acordes. Cada acorde sabe su parte (`si`), su índice base (`k`), su patrón y su color.
- Así la interfaz puede decir en cada momento qué suena.

---

## 7. Audio

**Contexto**

- Un único `AudioContext`, creado en el primer gesto para desbloquear iOS.
- Cadena de audio: voces → ganancia maestra (volumen) + envío a un convolver (reverberación de sala) → salida.
- El impulso de la reverberación se genera: ruido con caída exponencial.

**Instrumentos**

1. **Piano de cola**
   - 20 muestras MP3 mono de 80 kbps del Salamander Grand Piano (CC BY 3.0): Do, Re♯, Fa♯ y La de las octavas 2 a 6 (`audio/C2.mp3` … `audio/A6.mp3`), unos 1 MB en total.
   - Se cargan la primera vez que suena algo. Mientras tanto suena el sintetizado.
   - Cada nota usa la muestra más cercana, reafinada con `playbackRate`, con envolvente de apagado.
2. **Piano eléctrico:** síntesis FM al estilo Rhodes.
3. **Sintetizado:** osciladores con filtro paso bajo y envolvente. No descarga nada.

**Polifonía y corte**

- Las voces activas se guardan en una lista que se limpia al pasar de 160.
- `hush()` corta todo con una caída de 30 ms.

**Planificador**

- Cada 25 ms programa los eventos que caen en los próximos 150 ms.
- Los eventos visuales van a una cola ordenada que se pinta en `requestAnimationFrame` cuando llega su hora: notas on y off, cambio de acorde, pulso y cuenta de entrada. Así la luz coincide con el sonido.
- La cuenta de entrada son 4 clics, el primero más fuerte. El metrónomo acentúa el primer pulso.
- Un fin natural (`stop(true)`) deja sonar las colas. Parar a mano corta.

**Comportamiento**

- Al ocultar la pestaña se para todo.
- Mientras suena, la app pide que la pantalla no se apague (Wake Lock) y la suelta al parar.
- Con salida MIDI elegida, las notas van al teclado en lugar de sonar en la app (sección 10).

---

## 8. Ejemplos que suenan (`data-ex`)

Los textos de la ruta y de Teoría llevan botones `<button class="ex" data-ex="…">`. Suenan en el stage de su pantalla, y en Teoría en el del capítulo.

| Prefijo | Formato | Qué hace |
|---|---|---|
| `c:` | `c:Raíz:tipo:inversión[:b]` | Toca y muestra un acorde. `b` añade la fundamental en el bajo. |
| `v:` | `v:TÓNICA[m][s]\|grados[=notas]` | Toca una progresión en esa tonalidad, acorde a acorde, con su grado, inversión y notas. `m` es menor y `s`, con séptimas. |
| `s:` | `s:60=Do,62=Re,…` | Notas una tras otra, con su etiqueta. |
| `n:` | `n:48,55,64` | Notas a la vez. |
| `g:` | `g:` | Demostración de nota de adorno. |
| `d:` | `d:prog\|clave=valor…` | Reproduce una configuración completa; el botón pasa a «Parar». Claves: `key`, `bpm`, `meter`, `lh`, `rh`, `fill`, `every`, `scale`, `color`, `voic`, `custom`, `min`. |
| `j:` | igual que `d:` | Abre «Crea tu jam» con esa configuración. |
| `q:` | `q:juego\|nivel` | Abre Práctica en ese juego. |
| `t:` | `t:id` | Abre un truco. |
| `k:` | `k:pc` | Abre el explorador de acordes en esa tonalidad. |

---

## 9. Estado y persistencia

**Dónde se guarda**

- Todo vive en un objeto `S`, guardado en `localStorage` con la clave `piano0h` en cada cambio.
- En el entorno de artefactos de Claude, además, se registra una instantánea (`window.claude.hot`).

**Campos principales**

- `tab`, `intro`, `kbm` (`one` o `split`), `snd` (`grand`, `ep` o `synth`), `vol` y `rev`.
- `tr`: el progreso.
  - `ck` es el mapa de claves de paso hechas; manda sobre todo lo demás.
  - `cd` tiene el progreso de los cursos por índice.
  - `v`, las variantes elegidas; `sp`, la velocidad; `play`, la mano.
- `rt`: el nivel abierto (`id`) y el último visitado (`last`).
- `P`: el juego y el nivel de Práctica. `sc` y `sc2`: marcadores por juego y nivel, con racha, mejor racha y aciertos.
- `days`: las fechas con práctica, en formato AAAA-MM-DD.
- `J`: la configuración de «Crea tu jam». `X`: el estado del explorador.
- `th`: la pestaña de Teoría, el capítulo abierto y los capítulos leídos.
- `midi`, `mo` (`app` o `kb`), `mecho`, `qw` y `qo`: los ajustes de la sección 10.

**Migraciones.** Están marcadas en `S` para que corran una sola vez.

- `mig2` convierte el progreso antiguo por índices.
- `mig3` traduce los pasos de la ruta antigua de 10 niveles a claves, usando `K0`.

Una reconstrucción debe conservar las claves de paso `k` para no perder el progreso de nadie.

**Pasar el progreso a otro dispositivo**

- El código es `P0H1.` seguido del JSON de `S` en UTF-8, codificado en base64.
- «Copiar mi código» lo pone en el portapapeles; si no se puede, lo deja seleccionado en el recuadro.
- «Cargar este código» lo valida (debe tener `tr` y `J`) y pide una segunda pulsación. Entonces sustituye el estado y recarga la página.

---

## 10. Teclado MIDI y teclado del ordenador

**Conexión (Web MIDI)**

- Se conecta con «Conectar teclado», con `requestMIDIAccess` sin sysex.
- Si se aceptó una vez, la app se reconecta sola al cargar, pero solo si el permiso ya está concedido.
- Estados que se muestran:
  - sin soporte: «Funciona en Chrome o Edge, en ordenador y en Android; en iPhone y iPad no es posible»;
  - esperando permiso;
  - permiso denegado;
  - sin teclado conectado;
  - «Conectado: nombre».
- Conectar y desconectar en caliente actualiza el estado.

**Entrada**

- Se aceptan nota on y nota off, y el pedal CC64.
- Las teclas pulsadas se ven en morado, con su nombre, en el stage de la pantalla visible.
- Opcional: oír en la app lo que tocas («eco»). Viene apagado porque el teclado ya suena.
- En Práctica, Construye y Conducción, un gesto va de la primera tecla pulsada hasta soltarlas todas:
  - un gesto de una sola nota la añade o la quita de la selección, como tocar en pantalla;
  - un gesto de dos o más notas sustituye la selección y se comprueba solo;
  - si es correcto, sale la siguiente pregunta a los 1,8 s.

**Salida** («Lo que toca la app suena en: Tu teclado»)

- Cada nota se envía como nota on con marca de tiempo, convertida del reloj de audio a `performance.now()`.
- La nota off se programa con un temporizador. Si la misma nota vuelve a sonar antes, esa nota off se descarta.
- Al parar se vacía la cola (`clear()`) y se envían CC123 y CC120.
- La app deja de sonar por sí misma.
- Pensado para un Casio CT-S1 por USB, pero sirve cualquier teclado class-compliant.

**Teclado del ordenador**

- Se activa con «Usar el teclado del ordenador». Viene encendido.
- Usa la posición física de las teclas (`KeyboardEvent.code`), así que funciona con cualquier distribución.
- A S D F G H J K L Ñ son las blancas desde el Do central (y las dos teclas a la derecha de la Ñ siguen hasta el Fa); W E T Y U O P, las negras (y la tecla a la derecha de la P, el Fa♯).
- Z y X bajan o suben una octava, de dos por debajo a una por encima.
- Se ignora con modificadores y mientras se escribe en un campo de texto.
- Suena siempre y entra por el mismo camino que el MIDI: morado en pantalla y comprobación en Práctica.

---

## 11. Diseño visual

**Colores.** El tema claro y el oscuro salen del sistema con `light-dark()`:

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | #fbfaf8 | #141110 | Fondo |
| `--ink` | #1b1513 | #f4efea | Texto, botones principales |
| `--mute` | #6d635d | #aaa098 | Texto secundario |
| `--panel` | #f0ebe5 | #221d1b | Tarjetas |
| `--line` | #ddd4ca | #3a322e | Bordes |
| `--felt` | #a3162b | #ff5c70 | Acento: enlaces, pestaña activa, números de nivel |
| `--band` | #a3162b | #8e1426 | Cabecera, botones de selección activos, tarjeta «Empieza aquí» |
| `--rh` | #ffd23f | igual | Mano derecha |
| `--lh` | #3fb2ff | igual | Mano izquierda, foco |
| `--ok` | #16794a | #3ccf7e | Correcto, «¡Lo tengo!» |
| `--bad` | #c42a20 | #ff7064 | Error, borrar |

**Tipografía**

- Títulos en Fraunces 700, con interlineado 1,05.
- Texto en Inter: 400, 600 y 700; 16 px con interlineado 1,55.
- Las fuentes se sirven desde `fonts/`, sin servicios de terceros.

**Componentes**

| Componente | Aspecto |
|---|---|
| Tarjeta | Fondo `--panel`, radio de 14–18 px. |
| `.btn` | Alto mínimo 48 px, radio 12 px, fondo tinta. |
| `.tog` | Píldora con borde. Pulsado, en tinta. |
| `.seg` | Botones de 44 px. Pulsado, en `--band`. |
| Chips de tipo | Pequeños y redondeados. |
| Tablas `.tt2` | Dentro de `.tw`, con desplazamiento horizontal. |

**Espacio**

- Contenido a un máximo de 980 px, centrado, con 16 px de margen lateral.
- Áreas táctiles de al menos 44 px.

**Movimiento**

- Transiciones cortas.
- Con `prefers-reduced-motion` no hay animaciones.

**Icono:** fondo rojo con cuatro teclas blancas y dos negras; una blanca en amarillo y una negra en azul. Hay una versión maskable a sangre.

---

## 12. Accesibilidad, rendimiento y plataforma

**Accesibilidad**

- Botones de verdad, todos con nombre.
- Los selectores usan `aria-pressed`.
- Las correcciones y los avisos se anuncian (`aria-live`).
- Foco visible: contorno de 3 px en azul.
- Contraste AA en los dos temas.

**Rendimiento**

- `index.html` lleva todo el HTML, CSS y JS.
- No hay dependencias ni paso de compilación.
- Las muestras de piano se cargan al primer sonido.

**Instalable y sin conexión**

- `manifest.webmanifest` con los iconos de 192 y 512 px (este también maskable) y `theme-color` #a3162b.
- Un service worker (`sw.js`) solo en GitHub Pages y en localhost:
  - la página se pide primero a la red y, sin red, sale de la caché;
  - fuentes, iconos y muestras salen de la caché, y todo se guarda al instalar;
  - al cambiar esos archivos se sube `VERSION`.

**Compartir**

- Etiquetas Open Graph y Twitter con `img/og.png` (1200 × 630).

**Navegadores**

- Safari de iOS: el modo silencio apaga el audio web, y la app lo avisa.
- Chrome, Edge y Firefox actuales en escritorio y Android.

---

## 13. Pruebas y criterios de aceptación

Las pruebas se hacen con un navegador automatizado (Puppeteer y Chrome) contra un servidor local. Con `file://` no se cargan las muestras.

1. Sin errores de consola en ninguna vista, en claro y en oscuro, a 390 px y a 1280 px. Nada se sale en horizontal, salvo los carruseles.
2. Recorrer los 17 niveles y sus 83 pasos: cada paso se abre; los que tienen música suenan y encienden teclas; los retos llevan a Práctica y vuelven; los de jam abren el Jam.
3. El progreso antiguo, por índices o de la ruta de 10 niveles, se conserva.
4. Teoría:
   - los 12 capítulos se abren y todos sus ejemplos suenan en el stage del capítulo;
   - los ejemplos en menor dan los acordes correctos (`v:9ms|i|iv|V|i` da Lam, Rem, Mi y Lam);
   - el glosario filtra;
   - los enlaces entre la Ruta y Teoría funcionan en los dos sentidos.
5. Jam:
   - la automática recorre los estilos y su panel coincide con lo que suena;
   - los puntos de partida suenan;
   - la espaciadora arranca y para.
6. Práctica: cada juego responde bien a respuestas correctas e incorrectas; los marcadores y los retos se actualizan.
7. MIDI, con un teclado simulado:
   - conectar;
   - las teclas pulsadas se ven en morado;
   - un acorde correcto se comprueba solo;
   - la salida envía notas y, al parar, `clear` y CC123 y CC120.
8. Teclado del ordenador: los acordes con A S D F… se comprueban, y escribir en el buscador del glosario no suena.
9. Pasar el progreso: el código copiado y cargado en otro navegador reproduce el estado, y un código inválido se rechaza.
10. Sin conexión: tras una visita, la página, las fuentes y el piano funcionan sin red.

---

## 14. Si se rehace: recomendaciones

**Estructura propuesta**

- Separar el contenido del motor:
  - `contenido/` en JSON o Markdown con front matter: la ruta, los capítulos, el glosario, los estilos y las progresiones;
  - `motor/`: audio, planificador, voicing y patrones;
  - `ui/`: las vistas y el stage.
- TypeScript y módulos ES con un empaquetador ligero, manteniendo la publicación estática en GitHub Pages.

**Qué conservar**

- Las claves `k` de los pasos.
- La clave `piano0h` de `localStorage` y el formato `P0H1.` del código de progreso.
- Los nombres de los patrones.
- El mini-lenguaje `data-ex`, o una conversión automática a su sucesor.

**Ideas pendientes**

- Medir la precisión rítmica con MIDI.
- Modo «sigue la mano»: la app espera a que toques la nota correcta.
- Grabar lo que tocas por MIDI y reproducirlo.
- Más estilos en la jam automática.
- Retos de improvisación con MIDI.
- Exportar a MIDI lo que crea el Jam.

---
## Anexo A. La ruta completa

Generado a partir de los datos de la app (`RUTA`). Cada paso tiene una clave estable (`k`) con la que se guarda el progreso. Tipos de paso: **toca** (tocar con la app), **entiende** (explicación con ejemplos que suenan), **escucha** (oír y reconocer), **reto** (superar un juego de Práctica), **pieza** (la pieza del nivel, que entra en el repertorio) y **jam** (abre el Jam).

### Bloque 1: Los cimientos

El teclado, el ritmo, los acordes básicos y las tonalidades.

#### Nivel 1 · Primer día: suena bien desde ya

- **Gancho:** Empezamos tocando, no estudiando. En cinco minutos estarás improvisando algo que suena bien; después entenderás por qué.
- **Al final tocarás:** una improvisación con las dos manos en las teclas negras
- **Pieza para el repertorio:** Improvisación en teclas negras

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | toca | `impro` | Tu primera improvisación | Dos minutos sin parar. Aquí no existen las notas equivocadas. | `I` · Fa♯ mayor · izq.: Quinta abierta · der.: Improvisación (ejemplo) · 80 ppm |  |
| 2 | entiende | `teclado` | El mapa del teclado | Encuentra todos los Do de tu teclado y luego todos los Fa. |  | El teclado y las notas |
| 3 | entiende | `semitono` | Por qué no falla: tonos y semitonos | Busca en tu piano un semitono y un tono. |  | Distancias: semitonos, tonos e intervalos |
| 4 | pieza | `impro2` | Improvisa con las dos manos | Un minuto con las dos manos sin parar. Grábate con el móvil y escúchate. | `I` · Fa♯ mayor · izq.: Quinta abierta · der.: Nada (la tocas tú) · 80 ppm |  |

#### Nivel 2 · El pulso: tocar a tiempo

- **Gancho:** Antes de más notas, el ritmo: contar, sentir el pulso y tocar justo a tiempo. Con tres notas que no se mueven ya suena a banda sonora.
- **Al final tocarás:** la mano quieta con ritmo sobre cuatro acordes
- **Pieza para el repertorio:** La mano quieta, con ritmo

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | toca | `quieta` | La mano quieta | Dos vueltas. Fíjate en qué acorde te gusta más. | `vi IV I V` · Do mayor · izq.: Quinta abierta · der.: Mano quieta (5–1–9 de la tónica) · 64 ppm |  |
| 2 | entiende | `pulso` | Pulso, compás y figuras | Marca el pulso con el pie y cuenta en voz alta: primero negras, luego corcheas. |  | El ritmo: pulso, compás y figuras |
| 3 | toca | `quieta8` | Corcheas con la mano quieta | Dos vueltas contando en voz alta sin acelerarte. | `vi IV I V` · Do mayor · izq.: Quinta abierta · der.: Mano quieta en corcheas · 64 ppm |  |
| 4 | pieza | `quietap` | Tu pieza: la mano quieta, con ritmo | Cuatro vueltas seguidas sin parar. | `vi IV I V` · Do mayor · izq.: Una nota larga · der.: Mano quieta en corcheas · 64 ppm |  |

#### Nivel 3 · Acordes mayores y menores

- **Gancho:** Tres notas bien elegidas forman un acorde. Aprendes los dos tipos básicos, a distinguirlos de oído y a tocar cuatro seguidos.
- **Al final tocarás:** tus primeros cuatro acordes con las dos manos
- **Pieza para el repertorio:** Do – Lam – Fa – Sol

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | entiende | `mayormenor` | Mayor y menor | Toca Do y Dom en tu piano y escucha la diferencia de color. |  | Acordes de tres notas |
| 2 | reto | `retoear` | Oído: ¿alegre o triste? | 5 aciertos seguidos en el juego Oído, nivel Básico. | Oído, nivel Básico: 5 aciertos seguidos |  |
| 3 | reto | `retobuild` | Construye acordes | 5 aciertos seguidos en el juego Construye, nivel Básico. | Construye, nivel Básico: 5 aciertos seguidos |  |
| 4 | toca | `curso2-0` | Los cuatro acordes | Dos vueltas cambiando de acorde justo a tiempo. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 1 del curso `curso2` |  |
| 5 | toca | `curso2-1` | Ritmo base | Cuatro vueltas sin parar. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 2 del curso `curso2` |  |
| 6 | pieza | `curso2-2` | Tu pieza: los cuatro acordes con las dos manos | Dos vueltas con las dos manos. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 3 del curso `curso2` |  |

#### Nivel 4 · La izquierda en quintas

- **Gancho:** Aprendes la forma más útil de la mano izquierda, la quinta, y con ella montas la primera parte de una pieza ambiental.
- **Al final tocarás:** la primera parte de una pieza ambiental, con las dos manos
- **Pieza para el repertorio:** Pieza ambiental (parte A)

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | entiende | `quinta` | La quinta y el compás de 6 | Encuentra las cuatro quintas en tu piano sin mirar la app. |  | Acordes de tres notas |
| 2 | toca | `curso1-0` | Los cuatro acordes | Recorre los cuatro acordes siguiendo las teclas marcadas, dos vueltas seguidas. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 1 del curso `curso1` |  |
| 3 | toca | `curso1-1` | Sepáralas | Cuatro vueltas seguidas sin parar, contando en voz alta. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 2 del curso `curso1` |  |
| 4 | toca | `curso1-2` | Tres notas en la derecha | Dos vueltas siguiendo las teclas con contorno amarillo. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 3 del curso `curso1` |  |
| 5 | toca | `curso1-3` | El toque especial en La | Escucha la diferencia con el paso anterior y toca dos vueltas con el cambio. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 4 del curso `curso1` |  |
| 6 | pieza | `curso1-4` | Tu pieza: la parte A con las dos manos | Cuatro vueltas seguidas en velocidad Lenta; luego, en Media. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 5 del curso `curso1` |  |

#### Nivel 5 · La escala mayor y las tonalidades

- **Gancho:** Por qué Do mayor va solo con teclas blancas y Sol mayor lleva un Fa♯. Con eso puedes llevar cualquier canción a otra tonalidad.
- **Al final tocarás:** tus cuatro acordes en otra tonalidad
- **Pieza para el repertorio:** Sol – Mim – Do – Re

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | entiende | `escala` | La escala mayor | Toca la escala de Do y la de Sol con la derecha, subiendo y bajando. |  | Escalas: mayor, menor, pentatónica y blues |
| 2 | entiende | `tonalidad` | Qué es una tonalidad | Di sin mirar qué tecla negra lleva Sol mayor y cuál lleva Fa mayor. |  | Tonalidades y armaduras |
| 3 | toca | `transp` | Los cuatro acordes en Sol | Dos vueltas en Sol con la derecha, cambiando justo a tiempo. | `I vi IV V` · Sol mayor · izq.: Notas largas · der.: Acorde largo · 76 ppm |  |
| 4 | pieza | `transpp` | Tu pieza: los cuatro acordes en Sol | Cuatro vueltas seguidas en Sol. | `I vi IV V` · Sol mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm |  |

### Bloque 2: Acordes como un pianista

La familia de acordes, las inversiones, la mano izquierda y el ritmo.

#### Nivel 6 · Los acordes de la familia

- **Gancho:** Descubres qué acordes son «de la familia» en cada tonalidad y tocas la progresión de cientos de canciones.
- **Al final tocarás:** una balada con los cuatro acordes más famosos del pop
- **Pieza para el repertorio:** Balada pop (primera versión)

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | escucha | `cuatro` | Cuatro acordes, mil canciones | Escúchala y tararea encima. En este nivel la tocas tú. |  |  |
| 2 | entiende | `familia` | Los 7 acordes de Do | Toca los 7 acordes de Do subiendo, solo con teclas blancas. |  | Grados, funciones y cadencias |
| 3 | toca | `derecha` | La derecha: acordes largos | Cuatro vueltas cambiando a tiempo. | `I V vi IV` · Do mayor · izq.: Una nota larga · der.: Acorde largo · 76 ppm |  |
| 4 | toca | `izquierda` | Añade la izquierda | Dos vueltas con las dos manos. | `I V vi IV` · Do mayor · izq.: Una nota larga · der.: Acorde largo · 76 ppm |  |
| 5 | reto | `retowhat` | ¿Qué acorde es? | 5 aciertos seguidos en ¿Qué acorde es?, nivel Básico. | ¿Qué acorde es?, nivel Básico: 5 aciertos seguidos |  |
| 6 | pieza | `balada` | Tu balada, cantando encima | Cuatro vueltas seguidas. Prueba también a empezar en Lam: suena épica. | `I V vi IV` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 80 ppm |  |

#### Nivel 7 · Inversiones: deja de saltar

- **Gancho:** El truco que separa a un principiante de alguien que suena bien: cambiar de acorde casi sin mover la mano.
- **Al final tocarás:** la balada moviendo la mano lo mínimo, como un pianista
- **Pieza para el repertorio:** Balada pop con inversiones

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | toca | `rep7` | Repaso: tu balada | Dos vueltas seguidas. | `I V vi IV` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 80 ppm |  |
| 2 | escucha | `saltar` | Saltar o no saltar | Escucha las dos versiones un par de veces y mira el teclado. |  |  |
| 3 | entiende | `posiciones` | Las tres posiciones | Toca Do, Fa y Sol en sus tres posiciones, subiendo y bajando. |  | Inversiones y cómo enlazar acordes |
| 4 | reto | `retoinv` | Reconoce inversiones | 5 aciertos seguidos en ¿Qué acorde es?, nivel Inversiones. | ¿Qué acorde es?, nivel Inversiones: 5 aciertos seguidos |  |
| 5 | entiende | `reglaoro` | La regla de oro | Aplica la regla a Do → Fa → Sol en tu piano. |  | Inversiones y cómo enlazar acordes |
| 6 | reto | `retovoice` | Caminos cortos | 3 aciertos perfectos seguidos en el juego Conducción. | Conducción, nivel -: 3 aciertos seguidos |  |
| 7 | pieza | `baladainv` | Tu balada, versión pianista | Cuatro vueltas con «Tú: derecha» y dos con «Tú: las dos». | `I V vi IV` · Do mayor · izq.: Notas largas · der.: Acorde largo · 76 ppm |  |

#### Nivel 8 · La izquierda que se mueve

- **Gancho:** La izquierda deja de esperar y empieza a llevar el ritmo. Con un solo patrón, tus acordes suenan a canción.
- **Al final tocarás:** la balada con la izquierda en arpegio 1–5–8 y pedal
- **Pieza para el repertorio:** Balada pop 1–5–8

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | escucha | `ochoiz` | Ocho izquierdas | Escucha las ocho y elige tu favorita. |  | Acompañar: patrones, pedal y dinámica |
| 2 | toca | `iz158` | Izquierda 1–5–8, sola | Cuatro vueltas sin mirar el teclado. | `I V vi IV` · Do mayor · izq.: Balada 1–5–8 · der.: Acorde largo · 72 ppm |  |
| 3 | entiende | `pedal` | El pedal sin emborronar | Practica el cambio de pedal entre dos acordes, muy despacio. |  | Acompañar: patrones, pedal y dinámica |
| 4 | toca | `manosjuntas` | Manos juntas | Dos vueltas seguidas en velocidad Lenta. | `I V vi IV` · Do mayor · izq.: Balada 1–5–8 · der.: Acorde largo · 72 ppm |  |
| 5 | toca | `tresillo` | Otra izquierda: el tresillo | Dos vueltas con la app en la derecha. | `I V vi IV` · Do mayor · izq.: Tresillo 3+3+2 · der.: Acorde largo · 92 ppm |  |
| 6 | pieza | `balada158` | Tu balada 1–5–8 | Cuatro vueltas seguidas en velocidad Media; luego, en Normal. | `I V vi IV` · Do mayor · izq.: Balada 1–5–8 · der.: Acorde largo · 76 ppm |  |

#### Nivel 9 · Ritmo: el mismo acorde, otro estilo

- **Gancho:** Con los mismos acordes, el ritmo decide si suena a balada, a pop o a reggae. Aprendes a tocar entre los pulsos.
- **Al final tocarás:** la balada con ritmo de síncopa pop
- **Pieza para el repertorio:** Balada con síncopa

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | escucha | `sieteestilos` | Siete estilos | Escucha los siete y cuenta en voz alta con dos de ellos. |  | El ritmo: pulso, compás y figuras |
| 2 | toca | `sincopa` | Síncopa pop | Dos vueltas sin perder el pulso. | `I V vi IV` · Do mayor · izq.: Octavas pulsadas · der.: Síncopa pop · 88 ppm |  |
| 3 | toca | `contra` | Contratiempo: ska y reggae | Dos vueltas sin adelantarte. | `I V vi IV` · Do mayor · izq.: Octavas pulsadas · der.: Contratiempo (ska, reggae) · 96 ppm |  |
| 4 | pieza | `sincopap` | Tu balada con síncopa | Cuatro vueltas seguidas sin perder el pulso. | `I V vi IV` · Do mayor · izq.: Octavas pulsadas · der.: Síncopa pop · 84 ppm |  |

### Bloque 3: Estilo, blues e improvisación

El blues, inventar melodías y el color de las séptimas.

#### Nivel 10 · El blues y la séptima

- **Gancho:** Doce compases, tres acordes y una nota extra que les da el sabor del blues: la base del rock and roll.
- **Al final tocarás:** un rock and roll de 12 compases
- **Pieza para el repertorio:** Rock and roll de 12 compases

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | entiende | `sept7` | La séptima del blues | Toca Do y luego Do7, y escucha qué cambia. |  | Acordes de cuatro notas y otros colores |
| 2 | entiende | `blues` | El blues de 12 compases | Cuenta los 12 compases en voz alta mientras lo escuchas. |  | Progresiones que funcionan |
| 3 | toca | `iz56` | La izquierda 5–6 | Los 12 compases sin parar en velocidad Lenta. | `I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7` · Do mayor · izq.: Rock and roll 5–6 · der.: Golpes en 2 y 4 · 120 ppm |  |
| 4 | pieza | `rockp` | Tu rock and roll | Dos vueltas completas de 12 compases. Extra: prueba la rumba flamenca en Trucos. | `I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7` · Do mayor · izq.: Rock and roll 5–6 · der.: Golpes en 2 y 4 · 120 ppm |  |

#### Nivel 11 · Improvisar: escalas que no fallan

- **Gancho:** Con cinco o seis notas bien elegidas puedes inventar melodías encima de cualquier base. Empiezas sobre la balada y terminas sobre el blues.
- **Al final tocarás:** una improvisación sobre el blues
- **Pieza para el repertorio:** Improvisación sobre el blues

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | toca | `rep11` | Repaso: tu rock and roll | Una vuelta completa de 12 compases. | `I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7` · Do mayor · izq.: Rock and roll 5–6 · der.: Golpes en 2 y 4 · 120 ppm |  |
| 2 | entiende | `escalas` | Escalas que no fallan | Toca la pentatónica de Do subiendo y bajando, y luego desordénala. |  | Improvisar |
| 3 | toca | `imprbal` | Improvisa sobre la balada | Dos minutos sin parar. | `I V vi IV` · Do mayor · izq.: Balada 1–5–8 · der.: Improvisación (ejemplo) · 76 ppm |  |
| 4 | pieza | `imprblues` | Tu pieza: improvisa sobre el blues | Tres minutos sin parar, aunque te equivoques. | `I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7` · Do mayor · izq.: Boogie-woogie · der.: Improvisación (ejemplo) · 96 ppm |  |

#### Nivel 12 · Termina tu pieza ambiental

- **Gancho:** Vuelves a la pieza del nivel 4 con capas nuevas y una parte en la que la melodía la inventas tú.
- **Al final tocarás:** tu pieza ambiental completa, con una parte improvisada
- **Pieza para el repertorio:** Pieza ambiental completa

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | toca | `rep12` | Repaso: la parte A | Dos vueltas seguidas. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 |  |
| 2 | toca | `curso1-5` | Quintas que laten | Dos vueltas con la app en la izquierda; después, tú las dos manos. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 6 del curso `curso1` |  |
| 3 | toca | `curso1-6` | Terceras | Dos vueltas limpias, con las dos notas a la vez. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 7 del curso `curso1` |  |
| 4 | toca | `curso1-7` | Inventa tu melodía | Tres vueltas improvisando sin parar, aunque repitas notas. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 8 del curso `curso1` |  |
| 5 | pieza | `curso1-8` | Tu pieza completa | La pieza entera con «Tú: derecha». Cuando te salga, con «Tú: las dos». Ya tienes una pieza para tocar a quien quieras. | `i5 bVI5 iv5 V5` · Re menor · izq.: Fundamental y quinta (6 tiempos) · der.: Tres notas (6 tiempos) · 88 ppm · compás de 6 · paso 9 del curso `curso1` |  |

#### Nivel 13 · Color: séptimas y sus

- **Gancho:** Añadir una sola nota convierte acordes sencillos en sonido de jazz, de lo-fi o de pop moderno.
- **Al final tocarás:** una pieza lo-fi con acordes de séptima
- **Pieza para el repertorio:** Lo-fi: la forma que baja

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | escucha | `unanota` | Una nota más | Escucha cada color y elige tu favorito. |  | Acordes de cuatro notas y otros colores |
| 2 | entiende | `saltarblanca` | Saltar una tecla blanca | Construye Do maj7 y Rem7 en tu piano. |  | Acordes de cuatro notas y otros colores |
| 3 | toca | `formabaja` | La forma que baja | Dos vueltas con la app en la izquierda. | `IVmaj7 iii7 ii7 Imaj7` · Do mayor · izq.: Una nota larga · der.: Acorde rodado (lo-fi) · 72 ppm |  |
| 4 | toca | `iivi` | ii–V–I de jazz | Dos vueltas buscando las posiciones cercanas. | `ii7 V7 Imaj7` · Do mayor · izq.: Una nota larga · der.: Acorde largo · 80 ppm |  |
| 5 | reto | `retoearc` | Oído de color | 4 aciertos seguidos en Oído, nivel Avanzado. | Oído, nivel Avanzado: 4 aciertos seguidos |  |
| 6 | pieza | `lofip` | Tu pieza lo-fi | Cuatro vueltas seguidas. Luego prueba la forma subiendo. | `IVmaj7 iii7 ii7 Imaj7` · Do mayor · izq.: Una nota larga · der.: Acorde rodado (lo-fi) · 72 ppm |  |

### Bloque 4: Suena a pianista

Rellenos, acordes prestados y tu propia música.

#### Nivel 14 · Rellenos I: sus2 y giros

- **Gancho:** Los gestos pequeños entre acorde y acorde que hacen que suene a pianista. Empiezas por los más fáciles.
- **Al final tocarás:** Do – Lam – Fa – Sol con rellenos sus2 y giros
- **Pieza para el repertorio:** Rellenos sus2 y giros

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | escucha | `antesdesp` | Antes y después | Escucha las dos versiones y fíjate en qué pasa en los tiempos 3 y 4. |  | Acompañar: patrones, pedal y dinámica |
| 2 | toca | `curso2-3` | Relleno sus2 (fácil) | Dos vueltas con el relleno en los cuatro acordes. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 4 del curso `curso2` |  |
| 3 | toca | `curso2-4` | Relleno sus2 (rápido) | Dos vueltas en Lenta y luego en Media. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 5 del curso `curso2` |  |
| 4 | toca | `curso2-5` | Giro en el tiempo 4 | Dos vueltas sin perder el tiempo. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 6 del curso `curso2` |  |
| 5 | pieza | `rell1p` | Tu pieza: sus2 y giros | Entera con «Tú: derecha»; después, con las dos manos. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm |  |

#### Nivel 15 · Rellenos II: saltos, apoyaturas y cascadas

- **Gancho:** Los rellenos más vistosos, y al final todos juntos en una pieza de minuto y medio.
- **Al final tocarás:** tu pieza de Do–Lam–Fa–Sol con todos los rellenos
- **Pieza para el repertorio:** Do–Lam–Fa–Sol con adornos

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | toca | `curso2-6` | Salto de octava | Dos vueltas sin retrasarte en el salto. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 7 del curso `curso2` |  |
| 2 | toca | `curso2-7` | Apoyaturas sus2 / sus4 | Dos vueltas. Después, úsalo solo de vez en cuando. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 8 del curso `curso2` |  |
| 3 | toca | `curso2-8` | Cascada de sus2 | Primero la cascada sola, muy lenta; luego dos vueltas con la app. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 9 del curso `curso2` |  |
| 4 | pieza | `curso2-9` | Tu pieza completa | Tócala entera con «Tú: derecha» y después con las dos manos. | `I vi IV V` · Do mayor · izq.: Notas largas · der.: Negras en bloque · 76 ppm · paso 10 del curso `curso2` |  |

#### Nivel 16 · Acordes prestados y flamenco

- **Gancho:** Acordes de fuera de la tonalidad que ponen la piel de gallina, y el sonido más español del piano.
- **Al final tocarás:** una rumba con la cadencia andaluza
- **Pieza para el repertorio:** Rumba flamenca

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | toca | `final` | El final que emociona | Dos vueltas, escuchando qué pasa en el Fam. | `I IV iv I` · Do mayor · izq.: Notas largas · der.: Acorde largo · 60 ppm |  |
| 2 | entiende | `prestados` | Acordes prestados | Escucha los cuatro y apunta cuál quieres usar en tu canción. |  | Progresiones que funcionan |
| 3 | entiende | `menorV` | El V mayor en menor | Escucha las dos versiones y di cuál te pide más volver a Lam. |  | Grados, funciones y cadencias |
| 4 | pieza | `rumba` | Tu rumba con la andaluza | Dos vueltas contando «UNO y dos Y tres y CUA-tro y». | `i bVII bVI V` · La mayor · izq.: Octavas pulsadas · der.: Rumba · 104 ppm |  |

#### Nivel 17 · Modo héroe: tu propia música

- **Gancho:** Escuchas las progresiones más famosas, eliges los ingredientes y creas tu propia canción.
- **Al final tocarás:** tu propia progresión, con todo lo aprendido
- **Pieza para el repertorio:** Tu propia canción

| # | Tipo | Clave | Paso | Objetivo | Música o reto | Teoría |
|---|---|---|---|---|---|---|
| 1 | toca | `rep17` | Repaso: tu repertorio | Dos piezas seguidas sin mirar la app. |  |  |
| 2 | escucha | `plist` | Doce progresiones famosas | Elige dos que te gusten para inspirarte. |  | Progresiones que funcionan |
| 3 | jam | `creaprog` | Crea tu progresión | Una progresión tuya que te guste lo bastante como para tocarla cinco minutos. | Abre el Jam |  |
| 4 | pieza | `cancion` | Tu canción | Tócasela a alguien. | Abre el Jam |  |

## Anexo B. Teoría

### Capítulos

| # | Capítulo | Resumen | Se practica desde |
|---|---|---|---|
| 1 | El teclado y las notas (`teclado`) | Dónde está cada nota, qué son las octavas y las teclas negras, y cómo se numeran los dedos. | nivel 1 |
| 2 | Distancias: semitonos, tonos e intervalos (`distancias`) | Cómo se mide la distancia entre dos notas y cómo suena cada distancia. | nivel 1 |
| 3 | El ritmo: pulso, compás y figuras (`ritmo`) | Contar, medir cuánto dura cada nota y entender la síncopa y el contratiempo. | nivel 2 |
| 4 | Escalas: mayor, menor, pentatónica y blues (`escalas`) | Las escalas de las que salen los acordes y las melodías, y cómo sacarlas empezando en cualquier nota. | nivel 5 |
| 5 | Tonalidades y armaduras (`tonalidad`) | Qué significa tocar en Sol o en La menor, qué es la armadura y cómo transportar. | nivel 5 |
| 6 | Acordes de tres notas (`triadas`) | Cómo construir cualquier acorde mayor, menor, disminuido o aumentado, y cómo se escribe. | nivel 3 |
| 7 | Inversiones y cómo enlazar acordes (`inversiones`) | Cambiar el orden de las notas para mover la mano lo mínimo, y qué significa Do/Mi. | nivel 7 |
| 8 | Acordes de cuatro notas y otros colores (`cuatro`) | Séptimas, novenas y sextas: el sonido del blues, el jazz, el lo-fi y el pop moderno. | nivel 13 |
| 9 | Grados, funciones y cadencias (`grados`) | Por qué unos acordes suenan a casa y otros a tensión, y qué significan los números romanos. | nivel 6 |
| 10 | Progresiones que funcionan (`progresiones`) | Las progresiones más usadas, por qué funcionan y cómo darles emoción con acordes prestados. | nivel 17 |
| 11 | Acompañar: patrones, pedal y dinámica (`acompanar`) | Repartir el trabajo entre las manos, usar el pedal sin emborronar y tocar con matices. | nivel 8 |
| 12 | Improvisar (`improvisar`) | Ideas sencillas para inventar melodías que suenen bien sobre cualquier progresión. | nivel 11 |

El texto completo de cada capítulo, con sus tablas y ejemplos, está en `spec/contenido.json` (campo `TEO[].b`, HTML con botones `data-ex`).

### Glosario

| Término | Definición | Capítulo |
|---|---|---|
| Acorde | Varias notas que suenan a la vez. El básico, la tríada, tiene tres. | Acordes de tres notas |
| Acorde de quinta | Fundamental y quinta, sin tercera (Do5). Ni mayor ni menor: suena abierto. | Acordes de tres notas |
| Acorde prestado | Acorde que viene de la tonalidad menor del mismo nombre, como Fam en Do mayor. | Progresiones que funcionan |
| Alteración | Signo que sube o baja una nota: sostenido (♯), bemol (♭) o becuadro (♮). | El teclado y las notas |
| Apoyatura | Nota de fuera del acorde que cae en el tiempo y resbala a una nota del acorde. | Acompañar: patrones, pedal y dinámica |
| Armadura | Alteraciones fijas de una tonalidad, escritas al principio de la partitura. | Tonalidades y armaduras |
| Arpegio | Las notas de un acorde tocadas una detrás de otra en vez de a la vez. | Acompañar: patrones, pedal y dinámica |
| Bajo Alberti | Patrón de izquierda clásico: fundamental, quinta, tercera y quinta. | Acompañar: patrones, pedal y dinámica |
| Bajo caminante | Bajo que se mueve en negras, nota a nota, típico del jazz. | Acompañar: patrones, pedal y dinámica |
| Bajo pedal | Nota grave que se mantiene mientras los acordes cambian por encima. | Progresiones que funcionan |
| Bemol (♭) | Baja una nota un semitono: Mi♭ es la tecla negra de debajo de Mi. | El teclado y las notas |
| Blue note | Nota de la escala de blues entre la 4ª y la 5ª (Fa♯ en Do). | Escalas: mayor, menor, pentatónica y blues |
| Bordadura | Nota vecina que adorna a otra: sales un paso y vuelves. | Acompañar: patrones, pedal y dinámica |
| Cadencia | Final de una frase armónica, como V → I (auténtica) o IV → I (plagal). | Grados, funciones y cadencias |
| Cifrado | Forma de escribir los acordes: Do, Dom, Do7, Do/Mi… o en inglés C, Cm, C7, C/E. | Acordes de tres notas |
| Círculo de quintas | Las tonalidades ordenadas de quinta en quinta; cada paso añade un sostenido o un bemol. | Tonalidades y armaduras |
| Compás | Grupo de pulsos que se repite, normalmente de 4 en 4, con el 1 como tiempo fuerte. | El ritmo: pulso, compás y figuras |
| Conducción de voces | Pasar de un acorde a otro moviendo cada nota lo mínimo. | Inversiones y cómo enlazar acordes |
| Contratiempo | Tocar entre los pulsos, en las «y»: el sonido del ska y el reggae. | El ritmo: pulso, compás y figuras |
| Corchea | Nota que dura medio pulso. Se cuentan «1 y 2 y». | El ritmo: pulso, compás y figuras |
| Disminuido | Tríada de dos terceras menores (3 + 3 semitonos). Suena tensa: Si°. | Acordes de tres notas |
| Dominante | El V grado, y su función: crea tensión que pide volver a la tónica. | Grados, funciones y cadencias |
| Escala | Notas de una tonalidad en orden, de una nota a su octava. | Escalas: mayor, menor, pentatónica y blues |
| Estado fundamental | Acorde con la fundamental abajo. | Inversiones y cómo enlazar acordes |
| Fundamental | La nota que da nombre al acorde: Do en Do mayor. | Acordes de tres notas |
| Grado | Posición de una nota o un acorde en la escala, en números romanos: I, ii, iii… | Grados, funciones y cadencias |
| Intervalo | Distancia entre dos notas: tercera, quinta, octava… | Distancias: semitonos, tonos e intervalos |
| Inversión | El mismo acorde con otra nota que no es la fundamental abajo. | Inversiones y cómo enlazar acordes |
| Mayor / menor | Tipo de acorde o tonalidad. En la tríada lo decide la tercera: 4 semitonos mayor, 3 menor. | Acordes de tres notas |
| Metrónomo | Aparato o sonido que marca el pulso a un tempo fijo. | El ritmo: pulso, compás y figuras |
| Negra | Nota que dura un pulso. | El ritmo: pulso, compás y figuras |
| Nota de adorno | Nota rapidísima que resbala a la siguiente, como Re♯ → Mi. | Acompañar: patrones, pedal y dinámica |
| Octava | De una nota a la siguiente con el mismo nombre, 12 semitonos más arriba. | El teclado y las notas |
| Pedal de sustain | El pedal derecho: mantiene las notas sonando al soltar las teclas. | Acompañar: patrones, pedal y dinámica |
| Pentatónica | Escala de cinco notas sin semitonos entre ellas: no choca con casi nada. | Escalas: mayor, menor, pentatónica y blues |
| Progresión | Serie de acordes que se repite, como I–V–vi–IV. | Progresiones que funcionan |
| Pulso | El latido regular de la música, lo que marcas con el pie. | El ritmo: pulso, compás y figuras |
| Relativa menor | Tonalidad menor con las mismas notas que una mayor: La menor de Do mayor. | Tonalidades y armaduras |
| Relleno | Gesto corto entre acordes: giro, cascada, carrerilla… | Acompañar: patrones, pedal y dinámica |
| Semitono | La distancia más pequeña del piano: de una tecla a la de al lado. | Distancias: semitonos, tonos e intervalos |
| Séptima | Acorde de cuatro notas (1–3–5–7), como Do7 o Domaj7. | Acordes de cuatro notas y otros colores |
| Síncopa | Golpe fuera del pulso que se alarga por encima del pulso siguiente. | El ritmo: pulso, compás y figuras |
| Sostenido (♯) | Sube una nota un semitono: Do♯ es la tecla negra de encima de Do. | El teclado y las notas |
| Subdominante | El IV grado, y su función: sale de casa. | Grados, funciones y cadencias |
| Suspendido (sus2, sus4) | Acorde con la segunda o la cuarta en lugar de la tercera. Suena a la espera. | Acordes de tres notas |
| Tempo | Velocidad del pulso, en pulsos por minuto. | El ritmo: pulso, compás y figuras |
| Tonalidad | Conjunto de notas de una escala con una de ellas como casa. | Tonalidades y armaduras |
| Tónica | La nota y el acorde de casa de una tonalidad: el I. | Grados, funciones y cadencias |
| Tono | Dos semitonos: de Do a Re. | Distancias: semitonos, tonos e intervalos |
| Transportar | Llevar una canción a otra tonalidad moviendo todo la misma distancia. | Tonalidades y armaduras |
| Tresillo | Ritmo de 3+3+2 corcheas; también, tres notas en el espacio de dos. | El ritmo: pulso, compás y figuras |
| Tríada | Acorde de tres notas: fundamental, tercera y quinta. | Acordes de tres notas |

## Anexo C. Jam

### Estilos de la jam automática

#### Balada pop

I–V–vi–IV que va creciendo. Base: progresión `I V vi IV`, Do mayor, color pop moderno (add9 y m7), 72 ppm. Acorde final: `I`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| Intro | Notas largas | Acorde largo | 1 |  | Acordes largos en las dos manos para presentar la progresión. |
| A | Balada 1–5–8 | Acorde largo | 2 |  | La izquierda arpegia fundamental, quinta y octava; la derecha sostiene el acorde con color pop. |
| B | Balada 1–5–8 | Arpegio | 2 | cascada | La derecha también arpegia. Al final de cada vuelta, una cascada baja hacia el siguiente acorde. |
| C | Arpegio abierto 1–5–9 | Melodía en la nota de arriba | 2 | sus4 que resuelve en 3 | La izquierda se abre (1–5–9) y la derecha canta la nota de arriba de cada acorde. El último compás de cada vuelta hace sus4 → 3. |
| D | Octavas pulsadas | Síncopa pop | 2 | cromático en el bajo | Sube la energía: octavas pulsadas, síncopa pop y un bajo cromático que lleva al siguiente acorde. |
| Coda | Notas largas | Acorde largo | 1 |  | Vuelve la calma con acordes largos antes del final. |

#### Ambiente

Acordes abiertos que flotan. Base: progresión `vi IV I V`, Re mayor, color ambiente (add9 abiertos), 64 ppm. Acorde final: `I`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| Intro | Una nota larga | Mano quieta (5–1–9 de la tónica) | 1 |  | Una sola nota grave y la derecha quieta sobre la tónica: un colchón de sonido. |
| A | Arpegio abierto 1–5–9 | Mano quieta (5–1–9 de la tónica) | 2 |  | Arpegio abierto 1–5–9 en la izquierda; la derecha no se mueve y cada acorde la colorea distinto. |
| B | Arpegio abierto 1–5–9 | Arpegio | 2 |  | La derecha empieza a arpegiar acordes con novena añadida. |
| C | Quinta abierta | Cascada de sus2 | 2 |  | Quintas largas abajo y cascadas de sus2 arriba, como gotas. |
| Coda | Notas largas | Acorde largo | 1 |  | Acordes largos para cerrar. |

#### Lo-fi

Séptimas rodadas, muy relajado. Base: progresión `IVmaj7 V7 iii7 vi7`, Fa mayor, color tríadas, 72 ppm. Acorde final: `Imaj7`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| A | Notas largas | Acorde rodado (lo-fi) | 2 |  | Notas largas abajo y acordes de séptima rodados, como un guitarrista perezoso. |
| B | Balada 1–5–8 | Acorde rodado (lo-fi) | 2 | nota de adorno | La izquierda arpegia y aparecen notas de adorno que resbalan al acorde. |
| C | Notas largas | Melodía en la nota de arriba | 2 | vecino gospel | Melodía en la nota de arriba y un vecino gospel al final de cada vuelta. |
| D | Balada 1–5–8 | Síncopa pop | 2 |  | Algo más de ritmo con la síncopa pop, sin perder la calma. |

#### Canon

Ocho acordes que bajan, en arpegio. Base: progresión `I V vi iii IV I IV V`, Re mayor, color tríadas, 66 ppm. Acorde final: `I`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| A | Notas largas | Acorde largo | 1 |  | Los ocho acordes del Canon, largos: escucha cómo baja el bajo. |
| B | Balada 1–5–8 | Acorde largo | 1 |  | Arpegio en la izquierda y acordes sostenidos. |
| C | Balada 1–5–8 | Arpegio | 1 |  | Las dos manos arpegian, como en las versiones de boda. |
| D | Bajo Alberti | Melodía en la nota de arriba | 1 |  | Bajo Alberti clásico y la melodía en la nota de arriba. |
| E | Arpegio abierto 1–5–9 | Arpegio | 1 | cascada | Arpegios abiertos y una cascada al final de cada grupo de cuatro. |

#### La onda

Una onda de octavas entre las dos manos. Base: progresión ``, Do mayor, color tríadas, 66 ppm. Acorde final: `I`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| Forma | Fundamental en octava, larga | 3ª en octava, larga | 1 |  | Primero la forma sin onda: fundamental en octava abajo y la tercera en octava arriba. |
| Manos pequeñas | Onda para manos pequeñas | Onda para manos pequeñas | 1 |  | La onda con la versión sin octavas: fundamental y quinta, fundamental y tercera. |
| La onda | Onda: fundamental en octava | Onda: 3ª en octava | 2 |  | Cuatro ondas por compás de abajo arriba, siempre con la misma forma. |
| De paso | Onda: fundamental en octava | Onda: 3ª en octava | 1 | acorde de paso | En el último tiempo de cada acorde, la forma sobre la tecla de al lado del siguiente. |

#### Rock

Octavas y corcheas con energía. Base: progresión `I IV V IV`, Sol mayor, color tríadas, 124 ppm. Acorde final: `I`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| Intro | Octavas pulsadas | Negras en bloque | 1 |  | Octavas y acordes en negras para marcar el pulso. |
| A | Octavas en corcheas | Corcheas pop-rock | 2 |  | Octavas en corcheas y acordes en corcheas: el motor del rock. |
| B | Rock and roll 5–6 | Corcheas pop-rock | 2 | cromático en el bajo | El bajo 5–6 del rock and roll y un cromático para cambiar de acorde. |
| C | Tresillo 3+3+2 | Síncopa pop | 2 |  | Tresillo 3+3+2 abajo y síncopa arriba: más bailable. |

#### Boogie-woogie

Blues de 12 compases. Base: progresión `I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7`, Do mayor, color tríadas, 112 ppm. Acorde final: `I7`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| Motor | Boogie-woogie | Nada (la tocas tú) | 1 |  | Solo la izquierda: el patrón de boogie que no para. |
| A | Boogie-woogie | Golpes en 2 y 4 | 1 |  | La derecha golpea en el 2 y el 4, como una batería. |
| B | Boogie-woogie | Contratiempo (ska, reggae) | 1 |  | Acordes a contratiempo, entre los golpes de la izquierda. |
| C | Bajo caminante | Síncopa pop | 1 |  | Bajo caminante y síncopa: el blues se vuelve más jazzero. |

#### Rumba flamenca

Cadencia andaluza con rasgueo. Base: progresión `i bVII bVI V`, La mayor, color tríadas, 100 ppm. Acorde final: `i`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| A | Octavas pulsadas | Rumba | 2 |  | Octavas y el rasgueo de rumba en la derecha: fuerte en el 1, el «2y» y el 4. |
| B | Tresillo 3+3+2 | Rumba | 2 |  | El bajo pasa a tresillo y empuja más. |
| C | Octavas pulsadas | Síncopa pop | 2 | nota de adorno | Síncopa y notas de adorno que resbalan al acorde. |

#### Jazz suave

ii–V–I con bajo caminante. Base: progresión `ii7 V7 Imaj7`, Fa mayor, color tríadas, 96 ppm. Acorde final: `Imaj7`.

| Parte | Izquierda | Derecha | Vueltas | Rellenos | Qué explica la app |
|---|---|---|---|---|---|
| A | Notas largas | Acorde largo | 2 |  | Los tres acordes de la cadencia de jazz, largos, para oír cómo resuelven. |
| B | Bajo caminante | Síncopa pop | 2 |  | Bajo caminante en negras y acordes sincopados. |
| C | Bajo caminante | Contratiempo (ska, reggae) | 2 | vecino gospel | Acordes a contratiempo y un vecino gospel al final. |

### Puntos de partida de «Crea tu jam»

| Nombre | Descripción | Configuración |
|---|---|---|
| Balada pop | I–V–vi–IV con arpegio suave | `I V vi IV` · Do mayor · izq.: Balada 1–5–8 · der.: Acorde largo · 72 ppm |
| Ambiente | Acordes abiertos que flotan | `vi IV I V` · Re mayor · izq.: Arpegio abierto 1–5–9 · der.: Mano quieta (5–1–9 de la tónica) · 64 ppm |
| Lo-fi | Séptimas rodadas, muy relajado | `IVmaj7 V7 iii7 vi7` · Fa mayor · izq.: Notas largas · der.: Acorde rodado (lo-fi) · 72 ppm |
| Canon | Ocho acordes que bajan, en arpegio | `I V vi iii IV I IV V` · Re mayor · izq.: Balada 1–5–8 · der.: Arpegio · 66 ppm |
| La onda | Una onda de octavas entre las dos manos | `I iii IV vi V` · Do mayor · izq.: Onda: fundamental en octava · der.: Onda: 3ª en octava · 66 ppm |
| Rock | Octavas y corcheas con energía | `I IV V IV` · Sol mayor · izq.: Octavas en corcheas · der.: Corcheas pop-rock · 126 ppm |
| Boogie-woogie | Blues de 12 compases | `I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7` · Do mayor · izq.: Boogie-woogie · der.: Golpes en 2 y 4 · 116 ppm |
| Rumba flamenca | Cadencia andaluza con rasgueo | `i bVII bVI V` · La mayor · izq.: Octavas pulsadas · der.: Rumba · 100 ppm |
| Jazz suave | ii–V–I con bajo caminante | `ii7 V7 Imaj7` · Fa mayor · izq.: Bajo caminante · der.: Síncopa pop · 96 ppm |

## Anexo D. Vocabulario musical de la app

### Progresiones

| Id | Nombre | Grados | Tonalidad | ppm | Izquierda | Derecha | Escala para improvisar | Suena en | Descripción |
|---|---|---|---|---|---|---|---|---|---|
| `pop4` | Los 4 acordes del pop | `I V vi IV` | Do | 84 | Octavas pulsadas | Negras en bloque | pentatónica mayor | Let It Be, Someone Like You y cientos de éxitos | Optimista y redonda: la progresión más usada del pop. |
| `epica` | Pop épico | `vi IV I V` | Do | 80 | Balada 1–5–8 | Acorde largo | pentatónica mayor |  | Los mismos acordes del pop empezando por el menor: melancólica y épica. |
| `doowop` | Años 50 | `I vi IV V` | Do | 76 | Balada 1–5–8 | Arpegio | pentatónica mayor | Stand By Me y el doo-wop | Nostálgica, de balada clásica. |
| `rock` | Rock clásico | `I IV V IV` | Sol | 120 | Octavas pulsadas | Corcheas pop-rock | pentatónica mayor | Wild Thing y el rock de garaje | Tres acordes y mucha energía. |
| `canon` | Canon de Pachelbel | `I V vi iii IV I IV V` | Re | 72 | Balada 1–5–8 | Arpegio | pentatónica mayor | el Canon en Re y muchas baladas | Ocho acordes que bajan como una escalera. |
| `baja` | Bajo descendente | `I V/3 vi I/5 IV I/3 ii V` | Do | 72 | Notas largas | Acorde partido | pentatónica mayor | baladas de los 60 y 70 | Gracias a las inversiones, el bajo baja nota a nota: Do, Si, La, Sol, Fa, Mi, Re. |
| `andaluza` | Cadencia andaluza | `i bVII bVI V` | La menor | 96 | Octavas pulsadas | Síncopa pop | escala menor natural | el flamenco y Hit the Road Jack | El sonido de España. Ojo: el último acorde es mayor. |
| `jazz` | ii–V–I de jazz | `ii7 V7 Imaj7` | Do | 92 | Bajo caminante | Síncopa pop | pentatónica mayor | Autumn Leaves y casi todo el jazz | La cadencia más importante del jazz. |
| `blues` | Blues de 12 compases | `I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7` | Do | 104 | Boogie-woogie | Contratiempo (ska, reggae) | escala de blues | Johnny B. Goode y todo el rock and roll | Doce compases y tres acordes: la base del rock. |
| `royal` | Royal Road (J-pop, lo-fi) | `IVmaj7 V7 iii7 vi7` | Do | 78 | Balada 1–5–8 | Acorde largo | pentatónica mayor | el anime, el J-pop y el lo-fi | Dulce y nostálgica, con séptimas. |
| `mixo` | Rock con ♭VII | `I bVII IV I` | Re | 100 | Tresillo 3+3+2 | Corcheas pop-rock | pentatónica mayor | Sweet Home Alabama y el final de Hey Jude | Un acorde prestado que suena a rock de estadio. |
| `creep` | El iv menor | `I III IV iv` | Do | 84 | Balada 1–5–8 | Arpegio | pentatónica mayor | Creep (Radiohead) | El IV que se vuelve menor: emoción pura. |
| `custom` | Mi progresión | `` | Do | 84 | Octavas pulsadas | Negras en bloque | pentatónica mayor |  | Constrúyela tú con los botones de grados. |

### Patrones de mano izquierda

| Id | Nombre |
|---|---|
| `red` | Notas largas |
| `oct` | Octavas pulsadas |
| `balada` | Balada 1–5–8 |
| `alberti` | Bajo Alberti |
| `oompa` | Bajo y acorde |
| `tresillo` | Tresillo 3+3+2 |
| `boogie` | Boogie-woogie |
| `walk` | Bajo caminante |
| `pedal` | Pedal en la tónica |
| `uno` | Una nota larga |
| `quinta` | Quinta abierta |
| `endL` | Final |
| `amb` | Arpegio abierto 1–5–9 |
| `oct8` | Octavas en corcheas |
| `rock56` | Rock and roll 5–6 |
| `r5` | Fundamental y quinta (6 tiempos) |
| `ripL` | Onda: fundamental en octava |
| `ripL2` | Onda para manos pequeñas |
| `ripLb` | Fundamental en octava, larga |
| `rioL` | Río 1–5–8 (sigue la derecha) |
| `none` | Nada (la tocas tú) |

### Patrones de mano derecha

| Id | Nombre |
|---|---|
| `redonda` | Acorde largo |
| `bloque` | Negras en bloque |
| `corch` | Corcheas pop-rock |
| `partido` | Acorde partido |
| `arpeg` | Arpegio |
| `sinc` | Síncopa pop |
| `cont` | Contratiempo (ska, reggae) |
| `trem` | Trémolo |
| `bord` | Bordadura en la nota de arriba |
| `carr` | Carrerilla hacia el siguiente acorde |
| `sus2f` | Relleno sus2 (fácil) |
| `sus2r` | Relleno sus2 (rápido) |
| `sus2c` | Relleno sus2 de la tónica, arriba |
| `turn` | Giro en el tiempo 4 |
| `hop` | Salto de octava |
| `bump` | Apoyaturas sus2 / sus4 |
| `cascsus` | Cascada de sus2 |
| `mix4` | Rellenos variados |
| `tres0` | Tres notas sin cambio (6 tiempos) |
| `endR` | Final |
| `tres` | Tres notas (6 tiempos) |
| `q5` | Quintas que laten (6 tiempos) |
| `ter` | Terceras (6 tiempos) |
| `imp5` | Improvisa con 5 notas (6 tiempos) |
| `mix6` | Variantes mezcladas (6 tiempos) |
| `ripR` | Onda: 3ª en octava |
| `ripR2` | Onda para manos pequeñas |
| `ripRb` | 3ª en octava, larga |
| `b24` | Golpes en 2 y 4 |
| `rumba` | Rumba |
| `roll` | Acorde rodado (lo-fi) |
| `cima` | Melodía en la nota de arriba |
| `drone8` | Mano quieta en corcheas |
| `drone` | Mano quieta (5–1–9 de la tónica) |
| `rio` | Río (sigue a la izquierda) |
| `impro` | Improvisación (ejemplo) |
| `none` | Nada (la tocas tú) |

Patrones sin pedal (suenan secos): `oct8`, `rock56`, `boogie`, `walk`, `oompa`, `tresillo`, `corch`, `cont`, `b24`, `rumba`, `sinc`, `trem`.

### Tipos de acorde

| Id | Símbolo | Nombre | Intervalos (semitonos) |
|---|---|---|---|
| `maj` | (nada) | mayor | 0, 4, 7 |
| `min` | m | menor | 0, 3, 7 |
| `dim` | ° | disminuido | 0, 3, 6 |
| `aug` | + | aumentado | 0, 4, 8 |
| `dom7` | 7 | séptima de dominante | 0, 4, 7, 10 |
| `maj7` | maj7 | séptima mayor | 0, 4, 7, 11 |
| `m7` | m7 | menor séptima | 0, 3, 7, 10 |
| `m7b5` | m7♭5 | semidisminuido | 0, 3, 6, 10 |
| `sus2` | sus2 | suspendido de 2ª | 0, 2, 7 |
| `sus4` | sus4 | suspendido de 4ª | 0, 5, 7 |
| `add9` | add9 | con 9ª añadida | 0, 2, 4, 7 |
| `six` | 6 | con 6ª | 0, 4, 7, 9 |
| `p5` | 5 | de quinta (sin 3ª) | 0, 7 |
| `madd9` | m(add9) | menor con 9ª añadida | 0, 2, 3, 7 |

### Escalas, rellenos y colores

- Escalas: `pmaj` pentatónica mayor (0, 2, 4, 7, 9); `blues` escala de blues (0, 3, 5, 6, 7, 10); `menor` escala menor natural (0, 2, 3, 5, 7, 8, 10).
- Rellenos: `crom` cromático en el bajo; `casc` cascada; `sus` sus4 que resuelve en 3; `grace` nota de adorno; `gosp` vecino gospel; `pass` acorde de paso.
- Colores de acorde: `tri` tríadas; `sept` séptimas; `pop` pop moderno (add9 y m7); `amb` ambiente (add9 abiertos).

## Anexo E. Trucos y cursos

| Id | Grupo | Título | Etiqueta | Desde el nivel | Pasos | Fuente |
|---|---|---|---|---|---|---|
| `curso1` | cur | Tu primera pieza ambiental | Paso a paso | 4 | 9 | [Learn This Relaxing Ambient Piano Pattern in 8 Minutes](https://www.youtube.com/watch?v=PC7SJbtTyOA) |
| `curso2` | cur | Do–Lam–Fa–Sol con adornos | Paso a paso | 3 | 10 | [How to Add Fills, Runs and Embellishments to Chords](https://www.youtube.com/watch?v=Gcht0ISD2mw) |
| `vid1` |  | Ambiente en Re menor | Ambiente | 4 |  | [Learn This Relaxing Ambient Piano Pattern in 8 Minutes](https://www.youtube.com/watch?v=PC7SJbtTyOA) |
| `vid3` |  | La onda: suena a años de piano | Arpegio | 8 |  | [Play This & People Will Think You've Been Playing for Years](https://www.youtube.com/watch?v=vqYyMB7LCQ4) |
| `quieta` |  | La mano quieta | Ambiente | 2 |  |  |
| `abierto` |  | Arpegio abierto 1–5–9 | Ambiente | 8 |  |  |
| `cine` |  | Octavas que laten | Cine | 8 |  |  |
| `balada` |  | Balada pop de 4 acordes | Pop | 8 |  |  |
| `rio` |  | El río: arpegio a dos manos | Clásico | 12 |  |  |
| `lofi` |  | Lo-fi: la forma que baja | Lo-fi | 13 |  |  |
| `rock` |  | Rock and roll: la izquierda 5–6 | Rock | 10 |  |  |
| `rumba` |  | Rumba con la andaluza | Flamenco | 16 |  |  |
| `negras` |  | Solo teclas negras | Improvisar | 1 |  |  |
| `final` |  | El final que emociona | Cine | 16 |  |  |
| `vid2` | ado | Rellenos sus2, giros y cascadas | Adornos | 14 |  | [How to Add Fills, Runs and Embellishments to Chords](https://www.youtube.com/watch?v=Gcht0ISD2mw) |
| `rodar` | ado | Rodar el acorde | Adornos | 13 |  |  |
| `trem` | ado | Trémolo | Adornos | 14 |  |  |
| `bord` | ado | Bordadura en la nota de arriba | Adornos | 14 |  |  |
| `carr` | ado | Carrerilla hacia el siguiente acorde | Adornos | 14 |  |  |
| `gracia` | ado | Nota de adorno en cada acorde | Adornos | 14 |  |  |
| `cascada` | ado | Cascada al final de la frase | Adornos | 14 |  |  |
| `cromatico` | ado | Bajo que se acerca por semitonos | Adornos | 14 |  |  |
| `sus43` | ado | Suspensión 4 → 3 | Adornos | 14 |  |  |
| `mezcla` | ado | Todo junto: acompañar con adornos | Adornos | 15 |  |  |

### Vídeos de referencia

| Vídeo | En la app |
|---|---|
| [Learn This Relaxing Ambient Piano Pattern in 8 Minutes](https://www.youtube.com/watch?v=PC7SJbtTyOA) | En la Ruta: niveles 4 y 12. |
| [How to Add Fills, Runs and Embellishments to Chords](https://www.youtube.com/watch?v=Gcht0ISD2mw) | En la Ruta: niveles 3, 14 y 15. |
| [Play This & People Will Think You've Been Playing for Years](https://www.youtube.com/watch?v=vqYyMB7LCQ4) | En Trucos, desde el nivel 8. |

## Anexo G. Código de referencia de los patrones

Extraído de `index.html`. `ev(t,d,notas,vel)` crea un evento que empieza en el pulso `t`, dura `d` pulsos y lleva la intensidad `vel` (0–1). `rng(n)` es `[0,…,n-1]`. El contexto `c` de cada acorde (`ctxFor`) trae `B` (bajo), `O` (bajo + 12), `P5` (quinta sobre el bajo), `T3` (tercera sobre el bajo), `B2` (quinta por debajo, para bajos alternos), `LC` (hasta tres notas del acorde sobre el bajo, para la izquierda), `C` (voicing de la derecha), `x` (el acorde, con sus notas `tn`), `NX` y `NB` (acorde y bajo siguientes) y `S` e `i` (la secuencia y la posición).

### Patrones de mano izquierda y derecha

```js
const LHP={
 red:{n:'Notas largas',f:c=>[ev(0,4,[c.B,c.O],.72)]},
 oct:{n:'Octavas pulsadas',f:c=>[ev(0,2,[c.B,c.O],.8),ev(2,2,[c.B,c.O],.68)]},
 balada:{n:'Balada 1–5–8',f:c=>rng(8).map(i=>ev(i*.5,4-i*.5,[[c.B,c.P5,c.O,c.P5][i%4]],i%4?.5:.72))},
 alberti:{n:'Bajo Alberti',f:c=>rng(8).map(i=>ev(i*.5,.5,[[c.B,c.P5,c.T3,c.P5][i%4]],i%4?.5:.7))},
 oompa:{n:'Bajo y acorde',f:c=>[ev(0,.9,[c.B],.8),ev(1,.5,c.LC,.5),ev(2,.9,[c.B2],.72),ev(3,.5,c.LC,.5)]},
 tresillo:{n:'Tresillo 3+3+2',f:c=>[ev(0,1.4,[c.B],.85),ev(1.5,1.4,[c.P5],.7),ev(3,1,[c.O],.75)]},
 boogie:{n:'Boogie-woogie',f:c=>[0,c.t3i,7,9,10,9,7,c.t3i].map((o,i)=>ev(i*.5,.48,[c.B+o],i%2?.58:.78))},
 walk:{n:'Bajo caminante',f:c=>[ev(0,.95,[c.B],.8),ev(1,.95,[c.T3],.65),ev(2,.95,[c.P5],.7),ev(3,.95,[c.AP],.68)]},
 pedal:{n:'Pedal en la tónica',f:c=>[ev(0,4,[c.B,c.O],.7)]},
 uno:{n:'Una nota larga',f:c=>[ev(0,4,[c.B],.72)]},
 quinta:{n:'Quinta abierta',f:c=>[ev(0,c.M||4,[c.B,c.P5],.7)]},
 endL:{n:'Final',six:1,f:c=>[ev(0,c.M||4,[c.B,c.P5],.6)]},
 amb:{n:'Arpegio abierto 1–5–9',f:c=>rng(8).map(i=>ev(i*.5,4-i*.5,[[c.B,c.P5,c.B+14,c.P5][i%4]],i%4?.48:.66))},
 oct8:{n:'Octavas en corcheas',f:c=>rng(8).map(i=>ev(i*.5,.45,[c.B,c.O],i===0||i===3?.8:.52))},
 rock56:{n:'Rock and roll 5–6',f:c=>rng(8).map(i=>ev(i*.5,.45,[c.B,i%4<2?c.P5:c.B+9],i%2?.55:.72))},
 r5:{n:'Fundamental y quinta (6 tiempos)',six:1,f:c=>[ev(0,6,[c.B],.66),ev(1,5,[c.P5],.55)]},
 ripL:{n:'Onda: fundamental en octava',f:c=>rng(c.M||4).flatMap(k=>[ev(k,1.5,[c.B],k?.5:.62),ev(k+.25,1.25,[c.B+12],.45)])},
 ripL2:{n:'Onda para manos pequeñas',f:c=>rng(c.M||4).flatMap(k=>[ev(k,1.5,[c.B],k?.5:.62),ev(k+.25,1.25,[c.P5],.45)])},
 ripLb:{n:'Fundamental en octava, larga',f:c=>[ev(0,c.M||4,[c.B,c.B+12],.65)]},
 rioL:{n:'Río 1–5–8 (sigue la derecha)',f:c=>[ev(0,4,[c.B],.7),ev(.5,3.5,[c.P5],.55),ev(1,3,[c.O],.58)]},
 none:{n:'Nada (la tocas tú)',f:()=>[]}
};
const RHP={
 redonda:{n:'Acorde largo',f:c=>[ev(0,4,c.C,.62)]},
 bloque:{n:'Negras en bloque',f:c=>rng(4).map(i=>ev(i,.9,c.C,i%2?.5:.64))},
 corch:{n:'Corcheas pop-rock',f:c=>rng(8).map(i=>ev(i*.5,.42,c.C,i%2?.42:(i%4?.55:.66)))},
 partido:{n:'Acorde partido',f:c=>rng(4).flatMap(i=>[ev(i,.5,[c.C[0]],.58),ev(i+.5,.5,c.C.slice(1),.5)])},
 arpeg:{n:'Arpegio',f:c=>{const up=c.C.concat(c.C[0]+12),s=up.concat(up.slice(1,-1).reverse());return rng(8).map(i=>ev(i*.5,1,[s[i%s.length]],i%4?.48:.62))}},
 sinc:{n:'Síncopa pop',f:c=>[ev(0,1.4,c.C,.66),ev(1.5,1,c.C,.56),ev(3,.45,c.C,.5),ev(3.5,.45,c.C,.56)]},
 cont:{n:'Contratiempo (ska, reggae)',f:c=>rng(4).map(i=>ev(i+.5,.3,c.C,.56))},
 trem:{n:'Trémolo',f:c=>{const C=c.C,a=C[0],b=C[C.length-1];return [ev(0,2,C,.62)].concat(rng(8).map(k=>ev(2+k*.25,.25,[k%2?b:a],k%2?.42:.48)))}},
 bord:{n:'Bordadura en la nota de arriba',f:c=>{const C=c.C,top=C[C.length-1];return [ev(0,4,C.slice(0,-1),.55),ev(0,2,[top],.62),ev(2,.5,[sUp(c,top)],.5),ev(2.5,.5,[top],.48),ev(3,.5,[sDn(c,top)],.46),ev(3.5,.5,[top],.5)]}},
 carr:{n:'Carrerilla hacia el siguiente acorde',f:c=>{const r=[];let m=c.NX.rh[c.NX.rh.length-1];for(let k=0;k<4;k++){m=sDn(c,m);r.unshift(m)}return [ev(0,3,c.C,.62)].concat(r.map((x,k)=>ev(3+k*.25,.25,[x],.45+k*.05)))}},
 sus2f:{n:'Relleno sus2 (fácil)',f:c=>{const C=c.C,r=C[0],s2=sUp(c,r),f5=C[2];return [ev(0,.9,C,.62),ev(1,.9,C,.55)].concat([f5,s2,r,f5].map((m,k)=>ev(2+k*.5,2-k*.5,[m],k?.48:.55)))}},
 sus2r:{n:'Relleno sus2 (rápido)',f:c=>{const C=c.C,r=C[0],s2=sUp(c,r),f5=C[2];return [ev(0,.9,C,.62),ev(1,.9,C,.55)].concat([f5,s2,r,f5,s2,r].map((m,k)=>ev(2+k*.25,2-k*.25,[m],.47)))}},
 sus2c:{n:'Relleno sus2 de la tónica, arriba',f:c=>{const t=above(c.S.T.pc,71),s2=sUp(c,t),f5=t+7;return [ev(0,.9,c.C,.62),ev(1,.9,c.C,.55)].concat([f5,s2,t,f5].map((m,k)=>ev(2+k*.5,2-k*.5,[m],.48)))}},
 turn:{n:'Giro en el tiempo 4',f:c=>{const C=c.C,f5=C[2];return [0,1,2].map(i=>ev(i,.9,C,i?.55:.62)).concat([f5,sUp(c,f5),f5,sDn(c,f5)].map((m,k)=>ev(3+k*.25,.25,[m],.5)))}},
 hop:{n:'Salto de octava',f:c=>{const C=c.C;return [0,1,2].map(i=>ev(i,.9,C,i?.55:.62)).concat([ev(3,.5,[C[0]+12],.6),ev(3.5,.5,[C[2]],.5)])}},
 bump:{n:'Apoyaturas sus2 / sus4',f:c=>{const C=c.C,r=C[0],f5=C[2],x=c.i%2?sDn(c,f5):sUp(c,r);return [ev(0,4,[r,f5],.6),ev(0,.5,[x],.58),ev(.5,3.5,[C[1]],.52)]}},
 cascsus:{n:'Cascada de sus2',f:c=>{const t=above(c.S.T.pc,59),s2=sUp(c,t),f5=t+7;return [ev(0,.9,c.C,.62),ev(1,.9,c.C,.55)].concat([f5+12,s2+12,t+12,f5,s2,t].map((m,k)=>ev(2+k/3,2-k/3,[m],.5-k*.02)))}},
 mix4:{n:'Rellenos variados',f:c=>RHP[['sus2f','turn','hop','cascsus'][c.i%4]].f(c)},
 tres0:{n:'Tres notas sin cambio (6 tiempos)',six:1,f:c=>{const a=above(c.S.T.pc,59),b=sUp(c,a),d=sUp(c,b);return [a,b,d].map((m,k)=>ev(2+k,4-k,[m],k?.5:.55))}},
 endR:{n:'Final',six:1,f:c=>c.C.map((m,k)=>ev(k*.12,(c.M||4)-k*.12,[m],.5))},
 tres:{n:'Tres notas (6 tiempos)',six:1,f:c=>{const a=above(c.S.T.pc,59),b=sUp(c,a),d=sUp(c,b),n=c.x.c.deg===4?[a,a-1,b]:[a,b,d];return n.map((m,k)=>ev(2+k,4-k,[m],k?.5:.55))}},
 q5:{n:'Quintas que laten (6 tiempos)',six:1,f:c=>{const a=above(c.S.T.pc,59),lo=c.x.c.deg===4?a-1:a,hi=a+7;return rng(12).map(k=>ev(k*.5,1,[k%2?hi:lo],k%2?.36:.42))}},
 ter:{n:'Terceras (6 tiempos)',six:1,f:c=>{const a=above(c.S.T.pc,59),b=sUp(c,a),d=sUp(c,b),e=sUp(c,d),g=sUp(c,e),P=c.x.c.deg===4?[[a-1,b],[b,e],[a-1,b]]:[[a,d],[b,e],[d,g]];return P.map((n,k)=>ev(2+k,4-k,n,.5))}},
 imp5:{n:'Improvisa con 5 notas (6 tiempos)',six:1,f:c=>{
  const a=above(c.S.T.pc,59),pool=[a];for(let k=0;k<4;k++)pool.push(sUp(c,pool[pool.length-1]));const V=c.x.c.deg===4;if(V)pool.unshift(a-1);
  const rh=pickR([[[2,1],[3,1],[4,2]],[[2,.5],[2.5,.5],[3,1],[4,2]],[[2,1.5],[3.5,.5],[4,1],[5,1]],[[1.5,.5],[2,1],[3,1],[4,1],[5,1]],[[2,2],[4,.5],[4.5,1.5]]]);
  const ct=c.x.tn.map(t=>t.pc).concat(V?[md(a-1,12)]:[]);let k=pool.indexOf(MEL);if(k<0)k=pool.length>>1;
  return rh.map(([t,d],j)=>{
   if(j===rh.length-1){const ok=pool.map((m,q)=>q).filter(q=>ct.includes(pool[q]%12)&&(q!==k||pool.length<2));if(ok.length)k=ok.reduce((b,q)=>Math.abs(q-k)<Math.abs(b-k)?q:b,ok[0])}
   else if(V&&!j)k=0;else{const st=pickR([-1,-1,1,1,2,-2]);let n=k+st;if(n<0||n>=pool.length)n=k-st;k=Math.max(0,Math.min(pool.length-1,n))}
   MEL=pool[k];return ev(t,6-t,[pool[k]],j?.48:.55)})}},
 mix6:{n:'Variantes mezcladas (6 tiempos)',six:1,f:c=>RHP[['tres','q5','ter','imp5'][c.i%4]].f(c)},
 ripR:{n:'Onda: 3ª en octava',f:c=>{const t=ripT(c,c.B+12);return rng(c.M||4).flatMap(k=>[ev(k+.5,1,[t],.48),ev(k+.75,.75,[t+12],.5)])}},
 ripR2:{n:'Onda para manos pequeñas',f:c=>{const r=c.B+12,t=ripT(c,r);return rng(c.M||4).flatMap(k=>[ev(k+.5,1,[r],.48),ev(k+.75,.75,[t],.5)])}},
 ripRb:{n:'3ª en octava, larga',f:c=>{const t=ripT(c,c.B+12);return [ev(0,c.M||4,[t,t+12],.58)]}},
 b24:{n:'Golpes en 2 y 4',f:c=>[ev(1,.4,c.C,.6),ev(3,.4,c.C,.6)]},
 rumba:{n:'Rumba',f:c=>rng(8).map(i=>{const a=i===0||i===3||i===6;return ev(i*.5,a?.45:.2,c.C,a?.66:.3)})},
 roll:{n:'Acorde rodado (lo-fi)',f:c=>{const r=(t,d,v)=>c.C.map((m,k)=>ev(t+k*.07,d-k*.07,[m],v));return r(0,2.4,.55).concat(r(2.5,1.5,.48))}},
 cima:{n:'Melodía en la nota de arriba',f:c=>{const C=c.C;return [ev(0,3,[C[C.length-1]],.58),ev(3,1,[C[C.length-2]],.46)]}},
 drone8:{n:'Mano quieta en corcheas',f:c=>{const t=c.S.T.pc,a=above(md(t+7,12),63),b=above(t,a),d=above(md(t+2,12),b);return rng(8).map(i=>ev(i*.5,.5,[[a,b,d,b][i%4]],i%2?.45:.58))}},
 drone:{n:'Mano quieta (5–1–9 de la tónica)',f:c=>{const t=c.S.T.pc,a=above(md(t+7,12),63),b=above(t,a),d=above(md(t+2,12),b);return [a,b,d,b].map((m,i)=>ev(i,4-i,[m],i?.5:.6))}},
 rio:{n:'Río (sigue a la izquierda)',f:c=>{const tn=c.x.tn,t3=(tn.find(t=>base(t.lab)==='3')||tn[1]).pc,f5=(tn.find(t=>base(t.lab)==='5')||tn[2]||tn[1]).pc,a=above(t3,c.O),b=above(f5,a),d=above(tn[0].pc,b);return [ev(1.5,2.5,[a],.5),ev(2,2,[b],.52),ev(2.5,1.5,[d],.58),ev(3,1,[b],.5),ev(3.5,.5,[a],.46)]}},
 impro:{n:'Improvisación (ejemplo)',f:c=>{
  const sp=c.S.sc.iv.map(v=>md(c.S.T.pc+v,12)),pool=[];for(let m=66;m<=82;m++)if(sp.includes(m%12))pool.push(m);
  const rh=pickR([[[0,1],[1,1],[2,1.5],[3.5,.5]],[[0,1.5],[1.5,.5],[2,2]],[[0,.5],[.5,.5],[1,1],[2,.5],[2.5,1.5]],[[0,2],[2.5,.5],[3,1]],[[0,1],[1.5,.5],[2,1],[3,1]]]);
  let k=pool.indexOf(MEL);if(k<0)k=pool.length>>1;const ct=c.x.tn.map(t=>t.pc);
  return rh.map(([t,d],j)=>{
   if(!j){let bd=99,b=k;pool.forEach((m,q)=>{if(ct.includes(m%12)&&Math.abs(q-k)<bd){bd=Math.abs(q-k);b=q}});k=b}
   else k=Math.max(0,Math.min(pool.length-1,k+pickR([-2,-1,-1,1,1,2])));
   MEL=pool[k];return ev(t,d,[pool[k]],j?.5:.62)})}},
 none:{n:'Nada (la tocas tú)',f:()=>[]}
};
let MEL=null;

/* ---------- posiciones (voicings) ---------- */
```

### Expansión de una configuración en acordes y eventos

```js
function build(cfg){
 const p=PG(cfg.prog),min=p.id==='custom'?!!cfg.min:!!p.min,T=tonic(cfg.key,min),M=cfg.meter||4;
 let toks=(p.id==='custom'?cfg.custom||'':p.r).trim().split(/\s+/).filter(t=>rom(t,T));let secs=null;
 if(cfg.arr){secs=[];cfg.arr.forEach((a,si)=>{for(let k=0;k<a.n;k++)toks.forEach((t,j)=>secs.push({t,j,si,pr:a.rh,pl:a.lh,sec:a.lab,fl:a.fl,ev:a.ev,co:a.co}))});if(cfg.endTok)secs.push({t:cfg.endTok,j:-1,si:cfg.arr.length,pr:'endR',pl:'endL',sec:'Final'});toks=secs.map(x=>x.t)}
 let chords=toks.map(t=>rom(t,T)).filter(Boolean).map((c,i)=>colorize(c,secs&&secs[i]&&secs[i].co?Object.assign({},cfg,{color:secs[i].co}):cfg));
 if(!chords.length)chords=[rom('I',T)];
 const tn=chords.map(c=>tonesOf(c)),pcs=tn.map(t=>t.map(x=>x.pc));
 let rh=[];
 if(cfg.voic==='root')rh=pcs.map(x=>stack(x,cfg.lo||LO));
 else{let prev=null;for(let pass=0;pass<2;pass++)pcs.forEach((x,i)=>{prev=pick(x,prev);if(pass)rh[i]=prev})}
 const bs=[];let pb=null;
 for(let pass=0;pass<2;pass++)chords.forEach((c,i)=>{const pc=cfg.lh==='pedal'?T.pc:bassTone(c,tn[i]).pc;pb=pickBass(pc,pb,cfg.bassLo,cfg.bassHi);if(pass)bs[i]=pb});
 const du=p.dur&&p.id!=='custom'?p.dur:null;
 return{T,p,min,sc:SCALES[p.sc]||SCALES.pmaj,ch:chords.map((c,i)=>{let name=cname(c);if(cfg.lh==='pedal'&&T.pc!==rootPc(c.r)&&!name.includes('/'))name+='/'+nm(T);const sx=secs&&secs[i]||{};return{c,tn:tn[i],name,rom:c.tok,dur:du?(secs?(sx.j>=0?du[sx.j]:M*2):du[i])||4:M*(cfg.bars||1),rh:rh[i],B:bs[i],pr:sx.pr,pl:sx.pl,sec:sx.sec,fl:sx.fl,ev:sx.ev,co:sx.co,k:secs?sx.j:i,si:sx.si}})};
}
const labFor=(m,x,S)=>{const t=x.tn.find(y=>y.pc===md(m,12));return t?nm(t):nm(keySpell(md(m,12),S.T))};

function ctxFor(S,i){
 const x=S.ch[i],B=x.B,tn=x.tn,f5=tn.find(t=>base(t.lab)==='5'),t3=tn.find(t=>['3','2','4'].includes(base(t.lab)));
 const P5=f5?above(f5.pc,B):B+7,T3=t3?above(t3.pc,B):B+4;
 return{S,i,NX:S.ch[(i+1)%S.ch.length],x,B,O:B+12,P5,T3,B2:P5-12>=33?P5-12:P5,t3i:T3-B,C:x.rh,NB:S.ch[(i+1)%S.ch.length].B,
  LC:tn.filter(t=>t.pc!==md(B,12)).slice(0,3).map(t=>above(t.pc,B)).sort((a,b)=>a-b)};
}
function gen(S,i,cfg){
 const x=S.ch[i],dur=x.dur,M=cfg.meter||4,out=[],nb=Math.ceil(dur/M);let c=null;
 for(let b=0;b<nb;b++){
  c=ctxFor(S,i);c.M=M;const nx=b===nb-1?c.NB:c.B;c.AP=nx>c.B?nx-1:nx<c.B?nx+1:c.B+9;
  const add=(e,h)=>{const t=e.t+b*M;if(t<dur-1e-6)out.push({t,d:Math.min(e.d,dur-t),n:e.n,v:e.v,h})};
  (LHP[x.pl||cfg.lh]||LHP.oct).f(c).forEach(e=>add(e,'L'));
  (RHP[x.pr||cfg.rh]||RHP.bloque).f(c).forEach(e=>add(e,'R'));
 }
 fills(out,c,dur,i,S,cfg);return out;
}
function fillAt(S,i,cfg){const x=S.ch[i],F=(x&&x.fl)||cfg.fills||[];if(!F.length||(x&&x.sec==='Final'))return false;const ev=x&&x.ev!=null?x.ev:cfg.every;return !!ev||i%4===3||i===S.ch.length-1}
function fills(E_,c,dur,i,S,cfg){
 const x0=S.ch[i],F=(x0&&x0.fl)||cfg.fills||[];if(!F.length)return;
 if(!fillAt(S,i,cfg))return;
 const L=Math.max(0,dur-1),tn=c.x.tn,t3=tn.find(t=>base(t.lab)==='3'),f5=tn.find(t=>base(t.lab)==='5'),maj=t3&&t3.lab==='3';
 const cut=(h,from)=>{for(let k=E_.length-1;k>=0;k--){const e=E_[k];if(e.h!==h)continue;if(e.t>=from-1e-6)E_.splice(k,1);else if(e.t+e.d>from)e.d=from-e.t}};
 if(t3&&F.includes('sus')){
  const lim=Math.min(2,dur/2),more=[];
  E_.forEach(e=>{if(e.h!=='R'||e.t>=lim-1e-6)return;const o=e.n;e.n=o.map(m=>md(m,12)===t3.pc?m+(maj?1:2):m);if(e.t+e.d>lim+1e-6){more.push({t:lim,d:e.t+e.d-lim,n:o,v:e.v,h:'R'});e.d=lim-e.t}});
  E_.push(...more);
 }
 if(t3&&F.includes('grace')&&!F.includes('sus')){
  const g=c.C.find(m=>md(m,12)===t3.pc);
  if(g!=null){E_.forEach(e=>{if(e.h==='R'&&e.t<1e-6){e.t=.12;e.d=Math.max(.1,e.d-.12)}});E_.push({t:0,d:.13,n:[g-1],v:.5,h:'R',L:{[g-1]:nm(spell(md(g-1,12),(t3.l+6)%7))}})}
 }
 if(t3&&f5&&F.includes('gosp')&&dur>=3){
  const a=dur-2,nbr=c.C.map(m=>{const p=md(m,12);return p===t3.pc?m+(maj?1:2):p===f5.pc?m+(maj?2:1):m});
  cut('R',a);E_.push({t:a,d:.95,n:nbr,v:.58,h:'R'},{t:a+1,d:1,n:c.C,v:.55,h:'R'});
 }
 if(F.includes('pass')&&c.NB!==c.B){const pb=c.NB>c.B?sDn(c,c.NB):sUp(c,c.NB);if(pb!==c.B){cut('L',L);cut('R',L);const t3=sUp(c,sUp(c,pb+12));E_.push({t:L,d:1,n:[pb],v:.55,h:'L'},{t:L+.25,d:.75,n:[pb+12],v:.45,h:'L'},{t:L+.5,d:.5,n:[t3],v:.48,h:'R'},{t:L+.75,d:.25,n:[t3+12],v:.5,h:'R'})}}
 if(F.includes('crom')&&c.NB!==c.B){cut('L',L);const up=c.NB>c.B,ap=up?c.NB-1:c.NB+1,tt=c.NX.tn.find(t=>t.pc===md(c.NB,12)),e={t:L,d:1,n:[ap],v:.74,h:'L'};if(tt)e.L={[ap]:nm(spell(md(ap,12),(tt.l+(up?6:1))%7))};E_.push(e)}
 if(F.includes('casc')){cut('R',L);c.C.map(m=>m-12).concat(c.C).slice(-6).forEach((m,k)=>E_.push({t:L+k/6,d:1-k/6,n:[m],v:.42+k*.05,h:'R'}))}
}

/* ---------- sonido ---------- */
```
