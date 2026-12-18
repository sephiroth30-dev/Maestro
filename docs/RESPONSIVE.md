# Diseño responsive

Todas las pantallas se adaptan desde 360 px de ancho hasta 1920 px, en vertical y en
horizontal. La excepción es `/tv`, pensada para el televisor, que no se toca.

## Dónde vive

- `frontend/src/responsive.css`: capa única de reglas responsive, importada en `main.tsx`
  **después** de `index.css`. Si algo se ve mal en un ancho concreto, se arregla aquí y no
  con estilos en línea.
- `frontend/src/index.css`: el menú lateral pasa a cajón móvil en `max-width: 1024px`.

## Puntos de quiebre

| Ancho | Qué cambia |
|---|---|
| ≤1100 | Las filas de gráficos (`.charts-row`) pasan a 1 columna |
| ≤1024 | Menú lateral como cajón; la página deja 60 px arriba para el botón de menú |
| ≤900 | El menú de Configuración es una barra horizontal |
| ≤768 | Objetivos táctiles de 44 px; campos a 16 px |
| ≤640 | Encabezados con controles al 100 %; tablas `.tabla-tarjetas` pasan a tarjetas |
| ≤400 | Ajustes finos de teléfonos pequeños |
| ≥1600 | `.page` con ancho máximo 1440 px, centrado |

También `(pointer: coarse)` (táctil) y `(max-height: 500px)` (celular en horizontal).

## Utilidades

- `.table-scroll` (+ `--wide` para tablas de muchas columnas): contenedor con scroll
  horizontal y sombra lateral. **Toda tabla nueva va dentro de uno**; no usar
  `overflow: hidden` en el contenedor de una tabla, esconde columnas.
- `.tabla-tarjetas`: la tabla se vuelve tarjetas etiqueta/valor en ≤640 px. Cada `<td>` lleva
  `data-label="…"`; `tabla-tarjetas__titulo` es la primera línea de la tarjeta y
  `tabla-tarjetas__acciones` va al pie. Solo para tablas sin filtros ni orden por columna.
- Modales: `max-height: calc(100dvh - 24px)`; si envuelven cuerpo y pie en un `<form>`, solo
  el cuerpo hace scroll y el pie queda fijo.

## Cómo se verificó y límites

Se midió con Playwright + Chromium headless, con datos simulados (no producción), en 10
anchos (360, 390, 667 y 844 horizontal, 768, 800, 900, 1024, 1280, 1920) sobre 35 pantallas:
desborde horizontal de la página, contenido recortado, objetivos táctiles y tamaño de fuente
de los campos. El arnés no está en el repositorio.

Límites conocidos:

- No se probó en un teléfono real ni en Safari/iOS.
- Procedimientos, Profesionales y Sin Entidad siguen como tabla con scroll (sus encabezados
  son filtros y orden por columna); no pasan a tarjetas.
- Las casillas de la tabla de Entidades miden 24 px (mínimo WCAG 2.2, no los 44 px).
- Las tarjetas dependen de `:has()` (navegadores recientes); en uno antiguo se ve la tabla con scroll.
- La barra de Configuración no queda fija al desplazarse en móvil, para no chocar con el
  botón de menú.
