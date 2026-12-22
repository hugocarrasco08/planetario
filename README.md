# Planetario

Un planetario interactivo que calcula el cielo real de tu ciudad y te guía por lo que se puede ver esta noche. Funciona en el navegador, en español y en inglés, en ordenador y en móvil.

![Orión en la visita guiada, con el cielo de Palma](docs/captura.jpg)

## Ponerlo en marcha

Necesitas [Node.js](https://nodejs.org) 18 o posterior. No hay nada que instalar ni compilar.

```
node serve.mjs
```

Abre <http://localhost:4173>. Si haces doble clic en `index.html` no funcionará, porque el navegador no deja leer `sky.json` desde un archivo suelto. Hace falta conexión a internet para cargar la librería astronómica y las fuentes.

## Qué puedes hacer

**Visita guiada.** Se genera para cada lugar y cada noche. Elige los planetas visibles, la Luna, las lluvias de meteoros activas y las mejores constelaciones, y pone cada una a la hora en que mejor se ve. Te dice hacia dónde mirar y a cuántos puños sobre el horizonte. Puede avanzar sola y leerse en voz alta.

**Barra de la noche.** Va de mediodía a mediodía y muestra el día, el crepúsculo, la oscuridad y las horas con Luna. Arrástrala para mover el tiempo o pulsa reproducir para ver girar el cielo.

**Explorar**

| Función | Qué hace |
|---|---|
| Telescopio | Acerca el astro elegido: lunas de Júpiter, anillos de Saturno, fases, mares de la Luna |
| Encuéntralo en el cielo | Juego de cinco preguntas, sin nombres ni líneas |
| Dibuja una constelación | Une estrellas, ponle nombre y se guarda en tu navegador |
| Estelas de estrellas | Cuatro horas de giro, como en una foto de larga exposición |
| Sorpréndeme | Salta a algo que esté visible en ese momento |

**Capas.** Líneas, nombres, Vía Láctea, galaxias y cúmulos, horizonte, cuadrícula, camino del Sol y los planetas, contaminación lumínica, luz roja para usarlo fuera sin deslumbrarte, y sonido al tocar las estrellas.

**Controles.** Arrastra para mirar, usa la rueda o pellizca para acercar, y toca cualquier astro para ver sus datos. Con el mapa seleccionado también sirven las flechas, `+` y `-`.

## Cambiar el lugar por defecto

Con la zona horaria de España peninsular y Baleares se abre en Palma. En otras zonas usa una ciudad de esa misma zona. Desde el botón **Lugar** puedes elegir otra ciudad o escribir coordenadas, y se recuerda. Para cambiar el valor inicial, busca `'Europe/Madrid': 'Palma'` en `app.js`.

## Cómo está organizado

| Archivo | Contenido |
|---|---|
| `index.html`, `styles.css` | Estructura y aspecto |
| `app.js` | Cálculo del cielo, dibujo, visita, juego y controles |
| `tour.js` | Textos en los dos idiomas, ciudades, objetos y lluvias de meteoros |
| `sky.json` | 5.044 estrellas, figuras de constelaciones y Vía Láctea |
| `serve.mjs` | Servidor local mínimo |
| `tools/build-data.mjs` | Regenera `sky.json` a partir del catálogo original |

Para añadir una parada a la visita, copia una entrada de `STOPS` en `tour.js` y cambia sus coordenadas y textos.

## Precisión

Las posiciones salen de [Astronomy Engine](https://github.com/cosinekitty/astronomy). Se compararon la Luna, Marte, Júpiter y Saturno con [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) para Madrid el 23 de diciembre de 2026 a las 00:00 UTC. La diferencia fue de menos de 0,003°.

Lo que conviene saber:

- La refracción de la atmósfera se tiene en cuenta en las horas de salida y puesta, pero no al dibujar.
- Las colinas del horizonte son inventadas. Tu horizonte real puede tapar lo que esté bajo.
- La página no sabe si está nublado.
- Las estrellas de los cúmulos en el telescopio, las manchas de la Luna y las bandas de los planetas son ilustrativas.
- La Luna y los planetas se dibujan más grandes de lo real hasta que te acercas.

## Datos y licencias

Las estrellas y constelaciones vienen de [d3-celestial](https://github.com/ofrohn/d3-celestial). El texto de su licencia está en [THIRD_PARTY.md](THIRD_PARTY.md).
