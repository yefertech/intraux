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
