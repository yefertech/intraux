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
