# IntraUX

La curiosidad tiene otra dimensión. Plataforma educativa interactiva en 3D desarrollada por YeferTech.

## Desarrollo local

```sh
npm install
npm run dev
npm run lint
npx vitest run
npm run build
```

## Primera experiencia: cámara fotográfica

Prototipo procedural de una cámara sin espejo genérica, con 11 grupos seleccionables, separación progresiva, órbita, zoom, aislamiento y control de apertura. El cálculo de luz relativa emplea la relación ideal inversa al cuadrado del número f. No representa un dispositivo comercial ni una simulación óptica completa. El iris es una aproximación visual y aún no existen captura fotográfica, animación de obturación ni trazado físico de rayos.

## Arquitectura

- `src/engine/assembly`: transformación reutilizable de piezas y selección.
- `src/engine/rendering`: escena, iluminación y navegación.
- `src/experiences/camera`: manifiesto, geometría, interfaz y matemática de óptica.
- `public/branding`: identidad vectorial.
- `docs`: decisiones y evolución técnica.

Las geometrías se crean con Three.js y React Three Fiber. No requieren Blender, HDRI remotos ni modelos externos para ejecutar esta versión. En fases posteriores se reemplazarán o complementarán con GLB optimizados y modelos validados técnicamente.

La rama `development` contiene la integración; `main` se reserva para versiones estables. Netlify puede publicar `dist` usando `npm run build`; las rutas SPA se resuelven mediante `public/_redirects`.

## Pendientes

Validación visual en navegadores reales, anatomía de referencia, modelo GLB, simulador fotográfico, trazado de luz, imagen Open Graph rasterizada y accesibilidad avanzada.

Se recomienda versionar package-lock.json generado por npm install para instalaciones reproducibles.

## Tipografía y pruebas responsive

Google Sans (WOFF2 latino, pesos 400–700 según la configuración de IRIS) se sirve localmente desde `public/fonts/google-sans-latin.woff2`. Es una copia binaria exacta del archivo de IRIS (`yefertech/iris`, revisión `efc7bbfb7ecb8077728bd2f60b6fe811c66dbd88`, blob `b3eaca62081bfd5fa15bb3cd9aa6124f83659b85`). No requiere Fontsource ni peticiones a Google Fonts. La familia Google Sans se publica bajo SIL OFL 1.1; el aviso de licencia se conserva en `public/licenses/google-sans-OFL.txt`.

```sh
npx playwright install chromium
npm run build
npm run test:responsive
```

La comprobación Chromium cubre 1440×900, 768×1024, 390×844 y 320×720, tipografía cargada, controles, navegación, despiece, apertura y desbordamientos horizontales. Genera capturas en test-results/responsive. No sustituye las pruebas en dispositivos físicos.

La miniatura del catálogo se obtiene del modelo 3D ensamblado con una cámara ortográfica independiente y reutiliza el contexto WebGL de la portada. Se genera una sola vez en memoria por visita; el SVG local sirve de respaldo si no se puede capturar. No se añaden dependencias ni visores permanentes.

## Mesa de estudio y cuaderno de campo

En escritorio (desde 851 px), el laboratorio se ajusta a la altura dinámica del navegador: visor, bandeja de once piezas y controles quedan en la misma pantalla. El cuaderno tiene desplazamiento interno para conservar la lectura a alturas reducidas. En móvil se conserva la distribución vertical. Cada pieza contiene función, mecanismo, ejemplo práctico, sugerencia de observación y vínculos a piezas relacionadas; se distingue lo que ya simula el modelo de lo que se explica como concepto.

## Modo Probar: cámara M–01 operativa

Cinco escenarios 3D procedurales (atardecer, playa, ciudad diurna/nocturna y estudio) con iluminación propia, elementos a distintas distancias y objetos móviles. Usa el visor o gira el cuerpo de la cámara; la pantalla posterior recibe una textura del mismo render en directo. No se usan imágenes de fondo como sustituto de la escena.

- Visor: arrastra para orientar, toca para seleccionar el enfoque automático, WASD o botones de desplazamiento, rueda para acercarte físicamente. Flechas para orientar y espacio para disparar (fuera de controles de formulario).
- Objetivos: 24 mm f/2.8, 35 mm f/1.4, 85 mm f/1.8 y zoom 24–70 mm f/2.8. Cambian el campo visual y la longitud ilustrativa del barril.
- Exposición: M/A/S/P, apertura, velocidad, ISO, compensación en modos automáticos, balance de blancos, enfoque AF/MF y exposímetro.
- Cuerpo: dial de modo, dial configurable, interruptor, disparador, MENU, OK, PLAY, DISP y pantalla clicable. El dial y OK permiten recorrer/accionar páginas básicas del menú. Los controles equivalentes están disponibles también en la interfaz.
- Menú: temporizador, rejilla, sonido, función del dial y restablecimiento. Captura PNG de 960×640 a partir del render, galería de hasta 12 imágenes en memoria y descarga individual. Las fotografías y ajustes permanecen al cambiar de modo durante la sesión; las fotografías se pierden al recargar la página.

El motor usa un único contexto WebGL, una escena de entorno separada y render targets. El desenfoque por distancia se aproxima con el búfer de profundidad y el círculo de confusión; el movimiento se estima mediante tres muestras temporales cuando corresponde. El ruido, exposición y balance de blancos son aproximaciones didácticas, no una reproducción calibrada del sensor ni un trazado físico completo de lentes. Los escenarios son estilizados, no panoramas fotográficos. El sonido de disparo es sintetizado. El cuerpo no emula el firmware de ningún fabricante, no implementa vídeo, RAW ni todos los mecanismos físicos de una cámara comercial.

La LCD posterior también presenta sus propios indicadores de apertura, velocidad, ISO, focal, balance de blancos, enfoque y rejilla; se dibujan en una capa separada y no quedan incorporados en los PNG.

### Experiencia de cámara en escena

El cuerpo y el visor comparten una posición y orientación óptica. En la vista Cámara, arrastra para apuntar y utiliza WASD, la rueda o los botones para desplazarte; Q/E o +/− cambian la altura. Los botones «Ver el cuerpo» giran únicamente la cámara de observación, sin modificar la fotografía. El fondo se renderiza desde una perspectiva externa en el mismo entorno y el cuerpo se compone en una segunda pasada: no aparece en su propia captura. Esta composición no implementa todavía oclusiones ni colisiones físicas entre el cuerpo y el entorno.

Se añadió Luna y estrellas, un cielo procedural envolvente, una luna con textura de cráteres ilustrativa y un zoom 70–200 mm f/4. Este escenario inicia con ajustes orientativos de poca luz y enfoque lejano. La representación celeste no es un mapa astronómico real ni una simulación calibrada de las magnitudes estelares. Se ampliaron las velocidades de obturación hasta 15 s (la exposición sigue siendo una simulación, no una espera física de 15 s). Los entornos usan superficies texturizadas, agua animada, relieves y detalles adicionales.

El firmware utiliza los mismos iconos vectoriales que los controles gráficos. En MENU, el dial recorre las tres opciones de una página y continúa en la siguiente; OK modifica la opción resaltada. En la interfaz, los botones gráficos reemplazan todos los selectores nativos del modo Probar.

### Recetas de escena y guía interactiva

Ocho presets: paisaje dorado, costa luminosa, congelar movimiento, movimiento intencional, ciudad iluminada, retrato con fondo suave, paisaje de estrellas y detalle lunar. Al cambiar de escena se aplica su receta inicial; se puede elegir otra y pulsar Aplicar preset o modificar cualquier parámetro. La guía de diez pasos resalta los controles existentes, desplaza el panel cuando es necesario, explica cada decisión y permite aplicar el ajuste individual sin obligar a aceptarlo. Usa Motion y CSS, sin una dependencia adicional de Driver.js. Escape o Cerrar guía termina el recorrido.

La pantalla posterior acepta toques mediante coordenadas UV: icono de sistema o reproducción en la vista en directo, pestañas y filas del menú, volver, confirmar, anterior y siguiente en reproducción, y enfoque al tocar la escena en AF. La vista Visor también admite los toques del menú. El firmware y los controles físicos comparten el mismo estado. En el menú, las filas de valores recorren sus opciones al tocarse; los controles laterales permiten seleccionar valores directamente.

Los valores de las recetas están ajustados a los EV del entorno virtual, no a mediciones de una cámara real. La exposición de la Luna comparte el medidor aproximado del cielo, por lo que su receta no debe trasladarse literalmente a fotografía lunar real.

### Fidelidad entre visor y fotografía

El buffer final de la cámara M–01 contiene RGB de presentación de 8 bits. Se utiliza un shader de copia sin conversión adicional para el visor y la LCD, y el PNG conserva exactamente sus valores RGB, invirtiendo solo el orden vertical de las filas. La reproducción utiliza la misma convención. Esto elimina la elevación de brillo por gamma duplicada sin modificar los ajustes de exposición ni la gestión de color del mundo 3D. La rejilla y los indicadores siguen siendo capas independientes. Las pruebas comprueban valores RGB y comparan el PNG con una captura real del visor en Chromium; los elementos animados pueden variar ligeramente entre fotogramas.

### Análisis y comparación fotográfica

El histograma opcional del visor analiza una muestra RGB de 96×64 a un máximo de cuatro actualizaciones por segundo. Las fotografías incluyen estadísticas calculadas sobre los píxeles completos de la imagen final, no sobre datos RAW. Las advertencias de sombras y luces se basan en luminancia próxima a negro y blanco; la saturación de canales se informa aparte. No se impone un histograma ideal. Las ayudas no aparecen en los PNG.

En la galería, fija una fotografía como referencia A y selecciona otra como B para comparar encuadres, parámetros y diferencia teórica de exposición por apertura, obturación e ISO. Una diferencia de EV no representa por sí sola el brillo final de escenas distintas. La galería conserva 12 fotos por sesión y avisa cuando está llena en vez de borrar automáticamente la más antigua. Los ajustes, la pose y la referencia se mantienen al cambiar de modo; no persisten tras recargar. El menú y la reproducción suspenden las pasadas ópticas que no se necesitan, y el dial físico recorre las cinco páginas.
