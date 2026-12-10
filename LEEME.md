# Plantilla de video — Bodas de Oro

Genera un video de ~20 min con fotos, zoom suave (Ken Burns), transiciones, títulos de capítulo y música.
Sirve para probar el ritmo con fotos de relleno y luego cambiar a tus fotos reales.

## Requisitos
Solo Node.js 18 o superior. El ffmpeg se instala solo con `npm install`.

## Pasos (en PowerShell o CMD, dentro de esta carpeta)
1. `npm install`
2. `npm run fotos-prueba`            (descarga ~250 fotos de relleno; si no hay internet: `npm run fotos-prueba -- --offline`)
3. `npm run simular`                 (muestra la tabla de tiempos, no genera video)
4. `npm run preview`                 (video ligero 640x360 para revisar ritmo: ~5-10 min)
5. `npm run render`                  (video final 1920x1080: puede tardar de 20 min a más de 1 h)

El resultado queda en `salida/`.

## Con tus fotos reales
Copia tus fotos a `fotos/01_ANTES`, `fotos/02_BODA_CIVIL`, etc. y usa:
`npm run real:simular` -> `npm run real:preview` -> `npm run real:render`

## Opciones útiles
- Un solo bloque:  `npm run preview -- --bloque=04`
- Sin títulos:     `npm run preview -- --sin-titulos`
- Si se interrumpe, vuelve a correr el mismo comando: continúa donde se quedó.
- Liberar espacio al terminar: `npm run limpiar`
- Si usas otro ffmpeg: define la variable FFMPEG_PATH con su ruta.

Todo lo editable (nombres, textos, tiempos, colores, zoom, transición) está en `config.js`.

## Novedades de la versión 2
- Transiciones variadas (`transicionesFotos`) y fundido a negro entre capítulos (`transicionCapitulo`).
- 4 movimientos de cámara que se alternan: acercar, alejar, paneo a la derecha y paneo a la izquierda.
- Color de época por bloque (`estilo`: 'sepia', 'bn' o 'calido') y viñeta suave.
- Frases emotivas entre fotos (`frases` dentro de cada bloque).
- Leyendas sobre fotos específicas con `leyendas.json`.
- Textos automáticos: `{anios}` y `{dias}` (según `fechaBoda` y `fechaCelebracion`).
- Los títulos tienen un zoom lento y el video termina con un fundido a negro configurable (`fundidoFinal`).
