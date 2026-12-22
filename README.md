# Planetario

Un planetario interactivo que calcula el cielo real de tu ciudad y te guía por lo que se puede ver esta noche. Funciona en el navegador, en español y en inglés, en ordenador y en móvil.

**[Abrir el planetario](https://hugocarrasco08.github.io/planetario/)**

![Orión en la visita guiada, con el cielo de Palma](docs/captura.jpg)

## Ponerlo en marcha

Para usarlo basta con abrir [la web](https://hugocarrasco08.github.io/planetario/), también en el móvil. Si quieres ejecutarlo en tu ordenador:

Necesitas [Node.js](https://nodejs.org) 18 o posterior. No hay nada que instalar ni compilar.

```
node serve.mjs
```

Abre <http://localhost:4173>. Si haces doble clic en `index.html` no funcionará, porque el navegador no deja leer los datos desde un archivo suelto. Hace falta conexión a internet para cargar las librerías, las fuentes, la previsión del tiempo y la órbita de la Estación Espacial.

## Qué puedes hacer

**Visita guiada.** Se genera para cada lugar y cada noche. Elige los planetas visibles, la Luna, las lluvias de meteoros activas y las mejores constelaciones, y pone cada una a la hora en que mejor se ve. Te dice hacia dónde mirar y a cuántos puños sobre el horizonte. Puede avanzar sola y leerse en voz alta.

**Barra de la noche.** Va de mediodía a mediodía y muestra el día, el crepúsculo, la oscuridad y las horas con Luna. Arrástrala para mover el tiempo o pulsa reproducir para ver girar el cielo.

**Explorar**

| Función | Qué hace |
|---|---|
| ¿Merece la pena salir? | Nubes, viento y Luna de las próximas noches, con la mejor hora para observar |
| Calendario de eventos | Doce meses de eclipses, encuentros de planetas, lluvias de estrellas y lunas. Al tocar uno, el cielo salta a ese momento |
| Estación Espacial | Pasos visibles de los próximos diez días, con su recorrido dibujado en el cielo |
| Apunta al cielo | El mapa sigue al móvil. Necesita `https` y un móvil con brújula |
| Sistema solar en 3D | Los planetas en sus órbitas en la fecha que elijas, hasta cinco años antes o después |
| Figuras e historias | Dibujos de las constelaciones y la mitología de 39 de ellas, también de otras culturas |
| Tu diario | Lo que has visto de verdad, con fecha, notas y logros |
| Telescopio | Acerca el astro elegido: lunas de Júpiter, anillos de Saturno, fases, mares de la Luna |
| Encuéntralo en el cielo | Juego de cinco preguntas, sin nombres ni líneas |
| Dibuja una constelación | Une estrellas, ponle nombre y se guarda en tu navegador |
| Estelas de estrellas | Cuatro horas de giro, como en una foto de larga exposición |
| Sorpréndeme | Salta a algo que esté visible en ese momento |

![Orión con su figura mitológica](docs/figuras.jpg)

![El sistema solar en 3D](docs/sistema-solar.jpg)

**Montañas reales.** El horizonte es el que se ve desde cada lugar, calculado con datos de altitud. Vienen incluidas 17 localidades, nueve de ellas en Mallorca. Para otros sitios se calcula al elegirlos. La ficha de cada astro dice cuándo asoma por el monte y cuándo se esconde.

**Capas.** Líneas, nombres, Vía Láctea, galaxias y cúmulos, horizonte, montañas reales, figuras mitológicas, cuadrícula, camino del Sol y los planetas, contaminación lumínica, luz roja para usarlo fuera sin deslumbrarte, y sonido al tocar las estrellas.

**Controles.** Arrastra para mirar, usa la rueda o pellizca para acercar, y toca cualquier astro para ver sus datos. Con el mapa seleccionado también sirven las flechas, `+` y `-`.

## Cambiar el lugar por defecto

Con la zona horaria de España peninsular y Baleares se abre en Palma. En otras zonas usa una ciudad de esa misma zona. Desde el botón **Lugar** puedes elegir otra ciudad o escribir coordenadas, y se recuerda. Para cambiar el valor inicial, busca `'Europe/Madrid': 'Palma'` en `app.js`.

## Cómo está organizado

| Archivo | Contenido |
|---|---|
| `index.html`, `styles.css` | Estructura y aspecto |
| `app.js` | Cálculo del cielo, dibujo, visita, juego y controles |
| `tour.js` | Textos en los dos idiomas, ciudades, objetos y lluvias de meteoros |
| `extras.js` | Calendario, tiempo, Estación Espacial, diario, brújula, horizonte real y figuras |
| `solar.js` | Sistema solar en 3D |
| `myths.js` | Historias de las constelaciones |
| `horizons.json`, `iss.json` | Horizontes calculados y una copia de la órbita de la Estación, por si no hay conexión con CelesTrak |
| `art/` | Dibujos de las constelaciones |
| `sky.json` | 5.044 estrellas, figuras de constelaciones y Vía Láctea |
| `serve.mjs` | Servidor local mínimo |
| `tools/build-data.mjs` | Regenera `sky.json` a partir del catálogo original |
| `tools/build_horizons.py`, `tools/build_art.py` | Regeneran los horizontes y los dibujos (Python con numpy y Pillow) |

Para añadir una parada a la visita, copia una entrada de `STOPS` en `tour.js` y cambia sus coordenadas y textos.

## Precisión

Las posiciones salen de [Astronomy Engine](https://github.com/cosinekitty/astronomy). Se compararon la Luna, Marte, Júpiter y Saturno con [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) para Madrid el 23 de diciembre de 2026 a las 00:00 UTC. La diferencia fue de menos de 0,003°. También se compararon con Horizons dos pasos de la Estación Espacial sobre Palma (27 y 30 de diciembre de 2026) y la separación entre el Sol y la Luna en el eclipse del 2 de agosto de 2027, y coinciden.

Lo que conviene saber:

- La refracción de la atmósfera se tiene en cuenta en las horas de salida y puesta, pero no al dibujar.
- Las montañas son reales, pero los edificios y los árboles de tu calle no salen. El primer plano oscuro es decorativo.
- Si no se pueden cargar los datos de altitud de un sitio, se dibujan colinas inventadas.
- La órbita de la Estación cambia. Con datos de más de una semana, las horas pueden fallar por minutos, y la página avisa.
- El modo brújula se ha probado con sensores simulados, no con un móvil real.
- Las estrellas de los cúmulos en el telescopio, las manchas de la Luna y las bandas de los planetas son ilustrativas.
- La Luna y los planetas se dibujan más grandes de lo real hasta que te acercas.

## Dentro de Claude

La misma página publicada en Claude no puede consultar otras webs. Por eso allí no hay previsión del tiempo, la Estación usa la copia de `iss.json` y solo tienen montañas reales los lugares incluidos. A cambio, el diario se guarda en tu cuenta.

## Privacidad

Para la previsión y las montañas se envían las coordenadas del lugar elegido a Open-Meteo y se piden los mapas de altitud de esa zona a Amazon. El diario se queda en tu navegador, o en tu cuenta si usas la página dentro de Claude.

## Datos y licencias

Estrellas de [d3-celestial](https://github.com/ofrohn/d3-celestial), dibujos de [Stellarium](https://stellarium.org) (Johan Meuris), previsión de [Open-Meteo](https://open-meteo.com), órbita de [CelesTrak](https://celestrak.org) y altitudes de [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Los detalles de cada licencia están en [THIRD_PARTY.md](THIRD_PARTY.md).
