// Arma el video completo a partir de config.js y las carpetas de fotos.
//
//   node scripts/construir.js [opciones]
//     --real          usa tus fotos reales (carpeta "fotos") en vez de las de prueba
//     --preview       versión rápida y ligera (640x360), para revisar el ritmo
//     --simular       NO genera video: solo muestra la tabla de tiempos
//     --bloque=03     construye solo el bloque cuya carpeta empieza con "03"
//     --sin-titulos   omite portada, cierre y títulos de capítulo
//
// Cómo funciona: cada foto se convierte en un mini-clip con zoom suave (Ken Burns) y fondo
// desenfocado; los clips se guardan en "trabajo/" (si se interrumpe, al volver a correr
// continúa donde se quedó) y después se unen con transiciones en grupos.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import config from '../config.js';
import { RAIZ, EXT_AUDIO, fotosDeCarpeta, formatoTiempo, localizarFfmpeg, ejecutar } from './utiles.js';

// ---------- Opciones ----------
const args = process.argv.slice(2);
const tiene = (f) => args.includes(f);
const valor = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const MODO_REAL = tiene('--real');
const PREVIEW = tiene('--preview');
const SIMULAR = tiene('--simular');
const SIN_TITULOS = tiene('--sin-titulos');
const SOLO_BLOQUE = valor('bloque');

// ---------- Parámetros de calidad ----------
const W = PREVIEW ? 640 : config.video.ancho;
const H = PREVIEW ? 360 : config.video.alto;
const FPS = PREVIEW ? 15 : config.video.fps;
const T = config.transicion.segundos;
const ZOOM = config.zoom;
const GRUPO = 24; // cuántos clips se unen por pasada
const CODEC_INTERMEDIO = PREVIEW ? ['-preset', 'ultrafast', '-crf', '30'] : ['-preset', 'veryfast', '-crf', '14'];
const CODEC_FINAL = PREVIEW ? ['-preset', 'ultrafast', '-crf', '28'] : ['-preset', 'medium', '-crf', '18', '-movflags', '+faststart'];

const carpetaBase = path.join(RAIZ, MODO_REAL ? config.carpetaReal : config.carpetaPrueba);
const rel = (p) => path.relative(RAIZ, p).split(path.sep).join('/'); // rutas relativas con "/" (seguras en filtros de ffmpeg)
const hash = (...partes) => crypto.createHash('sha1').update(partes.join('|')).digest('hex').slice(0, 12);

// ---------- Textos con datos automáticos: {anios} y {dias} ----------
function llenar(texto) {
  if (!texto || !config.fechaBoda) return texto;
  const boda = new Date(config.fechaBoda + 'T12:00:00');
  const fiesta = new Date((config.fechaCelebracion || new Date().toISOString().slice(0, 10)) + 'T12:00:00');
  const dias = Math.round((fiesta - boda) / 86400000);
  let anios = fiesta.getFullYear() - boda.getFullYear();
  if (fiesta < new Date(fiesta.getFullYear(), boda.getMonth(), boda.getDate())) anios--;
  return texto.replaceAll('{anios}', anios).replaceAll('{dias}', dias.toLocaleString('es-MX'));
}

// ---------- Leyendas opcionales sobre fotos: leyendas.json ----------
// Formato:  { "02_BODA_CIVIL/001.jpg": "12 de junio de 1976" }
const rutaLeyendas = path.join(RAIZ, 'leyendas.json');
const leyendas = fs.existsSync(rutaLeyendas) ? JSON.parse(fs.readFileSync(rutaLeyendas, 'utf8')) : {};

// ---------- Plan: lista de clips ----------
const plan = []; // { tipo:'titulo'|'foto', seg, ... }
const resumen = [];

if (!SIN_TITULOS && !SOLO_BLOQUE) plan.push({ tipo: 'titulo', seg: config.segundosPortada, titulo: llenar(config.portada.titulo), subtitulo: llenar(config.portada.subtitulo) });

for (const bloque of config.bloques) {
  if (SOLO_BLOQUE && !bloque.carpeta.startsWith(SOLO_BLOQUE)) continue;
  const fotos = fotosDeCarpeta(path.join(carpetaBase, bloque.carpeta));
  if (fotos === null) { console.warn(`⚠ No existe la carpeta ${bloque.carpeta} en ${path.basename(carpetaBase)}/ — la salto.`); continue; }
  if (fotos.length === 0) { console.warn(`⚠ La carpeta ${bloque.carpeta} no tiene fotos (.jpg/.png/.webp) — la salto.`); continue; }
  if (bloque.segPorFoto <= T) { console.error(`✖ segPorFoto (${bloque.segPorFoto}) debe ser mayor que la transición (${T}).`); process.exit(1); }

  let seg = 0;
  if (!SIN_TITULOS) { plan.push({ tipo: 'titulo', seg: config.segundosTituloBloque, titulo: llenar(bloque.titulo), subtitulo: llenar(bloque.subtitulo), entrada: config.transicionCapitulo }); seg += config.segundosTituloBloque; }
  fotos.forEach((ruta, i) => {
    plan.push({
      tipo: 'foto', seg: bloque.segPorFoto, ruta, indice: i, estilo: bloque.estilo,
      leyenda: llenar(leyendas[`${bloque.carpeta}/${path.basename(ruta)}`]),
      entrada: config.transicionesFotos[i % config.transicionesFotos.length],
    });
    seg += bloque.segPorFoto;
    const frase = bloque.frases?.[i + 1];   // frase después de la foto número (i + 1)
    if (frase && !SIN_TITULOS) { plan.push({ tipo: 'frase', seg: config.segundosFrase, texto: llenar(frase), entrada: 'fade' }); seg += config.segundosFrase; }
  });
  resumen.push({ Bloque: bloque.carpeta, Fotos: fotos.length, 'Seg/foto': bloque.segPorFoto, Duración: formatoTiempo(seg) });
}

if (!SIN_TITULOS && !SOLO_BLOQUE && plan.length) plan.push({ tipo: 'titulo', seg: config.segundosCierre, titulo: llenar(config.cierre.titulo), subtitulo: llenar(config.cierre.subtitulo), entrada: config.transicionCapitulo });

if (plan.length === 0) {
  console.error('✖ No hay nada que construir. ¿Ya corriste "npm run fotos-prueba"? ¿Las fotos reales están en la carpeta "fotos"?');
  process.exit(1);
}

// Cada clip dura (seg + T): los últimos T segundos se solapan con el clip siguiente.
plan.forEach((c) => { c.dur = c.seg + T; });
const totalSeg = plan.reduce((s, c) => s + c.seg, 0) + T;

console.log(`\nFuente de fotos: ${path.basename(carpetaBase)}/  ${MODO_REAL ? '(REALES)' : '(de prueba)'}`);
console.table(resumen);
console.log(`Clips: ${plan.length}   |   Duración total estimada: ${formatoTiempo(totalSeg)}  (objetivo ≈ 20:00)\n`);
if (SIMULAR) { console.log('Modo --simular: no se generó video.'); process.exit(0); }

// ---------- Preparación ----------
const ffmpeg = await localizarFfmpeg();
const dirClips = path.join(RAIZ, 'trabajo', 'clips');
const dirNiveles = path.join(RAIZ, 'trabajo', 'niveles');
for (const d of [dirClips, dirNiveles, path.join(RAIZ, 'salida')]) fs.mkdirSync(d, { recursive: true });

const fuenteAbs = path.join(RAIZ, config.fuente || '');
if (!config.fuente || !fs.existsSync(fuenteAbs)) { console.error(`✖ No encuentro la fuente "${config.fuente}". Revisa config.js.`); process.exit(1); }

// ---------- Orientación EXIF (fotos de celular) ----------
// Se aplica a mano para que el resultado sea igual en cualquier versión de ffmpeg.
const ROTACION = { 2: 'hflip', 3: 'hflip,vflip', 4: 'vflip', 5: 'transpose=0', 6: 'transpose=1', 7: 'transpose=3', 8: 'transpose=2' };
let imageSize = null;
try { imageSize = (await import('image-size')).default; } catch { /* sin image-size: se asume orientación normal */ }
function filtroRotacion(ruta) {
  if (!imageSize) return '';
  try {
    const fd = fs.openSync(ruta, 'r');
    const buf = Buffer.alloc(512 * 1024);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    fs.closeSync(fd);
    const o = imageSize(buf.subarray(0, n)).orientation || 1;
    return ROTACION[o] ? ROTACION[o] + ',' : '';
  } catch { return ''; }
}

// ---------- Dibujo de textos (SVG -> PNG con resvg) ----------
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function oscurecer(hexColor, factor) {
  const n = parseInt(hexColor.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * factor));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function envolver(texto, max) {            // parte el texto en líneas (respeta los \n que escribas)
  const out = [];
  for (const parrafo of texto.split('\n')) {
    let linea = '';
    for (const palabra of parrafo.split(' ')) {
      if ((linea + ' ' + palabra).trim().length > max) { out.push(linea); linea = palabra; }
      else linea = (linea + ' ' + palabra).trim();
    }
    out.push(linea);
  }
  return out;
}
let Resvg = null;
async function aPng(svg, ancho, destino) {
  if (!Resvg) ({ Resvg } = await import('@resvg/resvg-js'));
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: ancho },
    font: { fontFiles: [fuenteAbs], loadSystemFonts: false, defaultFontFamily: 'Playfair Display' },
  }).render().asPng();
  fs.writeFileSync(destino, png);
}
const fondoSvg = (col) => `<defs><radialGradient id="g" cx="50%" cy="48%" r="75%">
    <stop offset="0%" stop-color="${col.fondo}"/><stop offset="100%" stop-color="${oscurecer(col.fondo, 0.35)}"/></radialGradient></defs>
    <rect width="1920" height="1080" fill="url(#g)"/>`;
const adorno = (col, y) => `<rect x="860" y="${y}" width="200" height="2" fill="${col.texto}" opacity="0.85"/>
    <path d="M960 ${y - 10} L969 ${y + 1} L960 ${y + 12} L951 ${y + 1} Z" fill="${col.texto}"/>`;

// ---------- Clip de FOTO: fondo desenfocado + foto completa + movimiento + estilo + leyenda ----------
const ESTILOS = {
  sepia: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131:0',
  bn: 'hue=s=0,eq=contrast=1.05',
  calido: 'colorbalance=rs=0.04:gs=0.01:bs=-0.04:rm=0.03:bm=-0.03',
};
function movimiento(i, N) {                // 4 movimientos que se van alternando
  const centroY = 'ih/2-(ih/zoom/2)';
  switch (i % 4) {
    case 0: return { z: `1+${ZOOM}*on/${N}`, x: 'iw/2-(iw/zoom/2)', y: centroY };            // acercar
    case 1: return { z: `${1 + ZOOM}-${ZOOM}*on/${N}`, x: 'iw/2-(iw/zoom/2)', y: centroY };  // alejar
    case 2: return { z: `${1 + ZOOM}`, x: `(iw-iw/zoom)*on/${N}`, y: centroY };              // paneo izquierda -> derecha
    default: return { z: `${1 + ZOOM}`, x: `(iw-iw/zoom)*(1-on/${N})`, y: centroY };         // paneo derecha -> izquierda
  }
}
async function renderFoto(c, salida) {
  const N = Math.round(c.dur * FPS);
  const W2 = Math.round((W * 1.5) / 2) * 2, H2 = Math.round((H * 1.5) / 2) * 2; // se trabaja a 1.5x para que el movimiento sea nítido
  const bw = Math.round(W / 8) * 2, bh = Math.round(H / 8) * 2;
  const m = movimiento(c.indice, N);
  const estilo = ESTILOS[c.estilo] ? ESTILOS[c.estilo] + ',' : '';
  let g =
    `[0:v]${filtroRotacion(c.ruta)}format=yuv420p,split=2[a][b];` +
    `[a]scale=${bw}:${bh}:force_original_aspect_ratio=increase,crop=${bw}:${bh},gblur=sigma=6,scale=${W2}:${H2},eq=brightness=-0.10[bg];` +
    `[b]scale=${W2}:${H2}:force_original_aspect_ratio=decrease[fg];` +
    `[bg][fg]overlay=(W-w)/2:(H-h)/2,` +
    `zoompan=z='${m.z}':x='${m.x}':y='${m.y}':d=${N}:s=${W}x${H}:fps=${FPS},${estilo}vignette=angle=PI/3.5,format=yuv420p`;
  const entradas = ['-noautorotate', '-i', c.ruta];
  if (c.leyenda) {
    const col = config.colores;
    const tam = Math.floor(Math.min(52, 1700 / (c.leyenda.length * 0.5)));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
      <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.65"/></linearGradient></defs>
      <rect x="0" y="760" width="1920" height="320" fill="url(#s)"/>
      <text x="960" y="975" text-anchor="middle" font-family="Playfair Display" font-size="${tam}" fill="${col.subtexto}">${esc(c.leyenda)}</text>
      <rect x="900" y="1000" width="120" height="2" fill="${col.texto}" opacity="0.8"/></svg>`;
    const capPng = salida + '.cap.png';
    await aPng(svg, W, capPng);
    entradas.push('-loop', '1', '-framerate', String(FPS), '-i', capPng);
    g += `[base];[1:v]scale=${W}:${H},format=rgba,fade=t=in:st=${T}:d=0.8:alpha=1,fade=t=out:st=${(c.dur - T - 0.8).toFixed(2)}:d=0.8:alpha=1[cap];[base][cap]overlay=0:0:format=auto,format=yuv420p[v]`;
  } else {
    g += '[v]';
  }
  await ejecutar(ffmpeg, [...entradas, '-filter_complex', g, '-map', '[v]', '-frames:v', String(N), '-r', String(FPS), '-c:v', 'libx264', ...CODEC_INTERMEDIO, '-pix_fmt', 'yuv420p', '-an', salida]);
  if (c.leyenda) fs.rmSync(salida + '.cap.png', { force: true });
}

// ---------- Clip de TÍTULO y de FRASE: se dibujan como imagen y se animan con un zoom lento ----------
async function renderTitulo(c, salida) {
  const col = config.colores;
  let contenido;
  if (c.tipo === 'frase') {
    const lineas = envolver(c.texto, 52);
    const tam = Math.floor(Math.min(64, 1650 / (Math.max(...lineas.map((l) => l.length)) * 0.5)));
    const y0 = 540 - ((lineas.length - 1) * tam * 1.45) / 2 + tam * 0.3;
    contenido = adorno(col, 330) +
      lineas.map((l, k) => `<text x="960" y="${y0 + k * tam * 1.45}" text-anchor="middle" font-family="Playfair Display" font-size="${tam}" fill="${col.subtexto}">${esc(l)}</text>`).join('') +
      adorno(col, 750);
  } else {
    const t1 = Math.floor(Math.min(120, 1650 / (c.titulo.length * 0.52)));
    const t2 = Math.floor(Math.min(48, 1650 / (Math.max(1, (c.subtitulo || '').length) * 0.52)));
    contenido = `<text x="960" y="${470 + t1 * 0.3}" text-anchor="middle" font-family="Playfair Display" font-size="${t1}" fill="${col.texto}">${esc(c.titulo)}</text>` + adorno(col, 600) +
      (c.subtitulo ? `<text x="960" y="${700 + t2 * 0.3}" text-anchor="middle" font-family="Playfair Display" font-size="${t2}" fill="${col.subtexto}">${esc(c.subtitulo)}</text>` : '');
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">${fondoSvg(col)}${contenido}</svg>`;
  const archivoPng = salida + '.png';
  await aPng(svg, Math.round(W * 1.5), archivoPng);   // se dibuja a 1.5x para poder hacer zoom sin perder nitidez
  const N = Math.round(c.dur * FPS);
  const vf = `zoompan=z='1+0.05*on/${N}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${N}:s=${W}x${H}:fps=${FPS},format=yuv420p`;
  await ejecutar(ffmpeg, ['-i', archivoPng, '-vf', vf, '-frames:v', String(N), '-r', String(FPS), '-c:v', 'libx264', ...CODEC_INTERMEDIO, '-pix_fmt', 'yuv420p', '-an', salida]);
  fs.rmSync(archivoPng, { force: true });
}

// ---------- Paso 1: renderizar todos los clips (con caché y en paralelo) ----------
const cpus = os.cpus().length;
const concurrencia = Math.max(1, Math.min(4, Math.floor(cpus / 2)));
let hechos = 0;
const t0 = Date.now();

function claveClip(c) {
  if (c.tipo === 'foto') {
    const st = fs.statSync(c.ruta);
    return hash('foto', c.ruta, st.mtimeMs, st.size, c.dur, W, H, FPS, ZOOM, c.indice % 4, c.estilo, c.leyenda, T);
  }
  return hash(c.tipo, c.titulo, c.subtitulo, c.texto, c.dur, W, H, FPS, JSON.stringify(config.colores), config.fuente);
}

async function trabajar(c) {
  const salida = path.join(dirClips, `${claveClip(c)}.mp4`);
  c.archivo = salida;
  if (!(fs.existsSync(salida) && fs.statSync(salida).size > 0)) {
    const tmp = salida + '.tmp.mp4';
    await (c.tipo === 'foto' ? renderFoto(c, tmp) : renderTitulo(c, tmp)); // 'titulo' y 'frase'
    fs.renameSync(tmp, salida); // solo queda "completo" si terminó bien
  }
  hechos++;
  const mins = ((Date.now() - t0) / 60000).toFixed(1);
  process.stdout.write(`\r  Paso 1/2 · clips listos: ${hechos}/${plan.length}  (${mins} min)   `);
}

console.log(`Paso 1/2: creando ${plan.length} clips (${concurrencia} en paralelo). Si se interrumpe, vuelve a correr el mismo comando y continúa.`);
let sig = 0;
await Promise.all(Array.from({ length: concurrencia }, async () => { while (sig < plan.length) await trabajar(plan[sig++]); }));
console.log('\n');

// ---------- Música ----------
let musica = null;
if (config.musicaArchivo) {
  const p = path.join(RAIZ, config.musicaArchivo);
  if (fs.existsSync(p)) musica = p; else console.warn(`⚠ No encontré ${config.musicaArchivo}`);
} else {
  const dir = path.join(RAIZ, 'musica');
  const lista = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => EXT_AUDIO.test(f)).sort() : [];
  if (lista.length) musica = path.join(dir, lista[0]);
}
console.log(musica ? `Música: ${path.basename(musica)}` : 'Sin música (pon un .mp3 en la carpeta /musica).');

// ---------- Paso 2: unir con transiciones (en grupos, para no saturar la memoria) ----------
async function unir(items, salida, esFinal) {
  const n = items.length;
  const entradas = items.flatMap((it) => ['-threads', '1', '-i', it.archivo]);
  let g = '', cur = '[0:v]', acc = items[0].dur;
  for (let k = 1; k < n; k++) {
    g += `${cur}[${k}:v]xfade=transition=${items[k].entrada || config.transicion.nombre}:duration=${T}:offset=${(acc - T).toFixed(3)}[x${k}];`;
    cur = `[x${k}]`;
    acc += items[k].dur - T;
  }
  const total = acc;
  const extras = [];
  let mapAudio = [];
  if (esFinal) {
    g += `${cur}fade=t=in:st=0:d=1,fade=t=out:st=${(total - (config.fundidoFinal ?? 1.5)).toFixed(3)}:d=${config.fundidoFinal ?? 1.5},format=yuv420p[vout]`;
    if (musica) {
      extras.push('-stream_loop', '-1', '-i', musica);
      g += `;[${n}:a]afade=t=in:d=2,afade=t=out:st=${Math.max(0, total - 4).toFixed(3)}:d=4,aresample=48000[aout]`;
      mapAudio = ['-map', '[aout]', '-c:a', 'aac', '-b:a', '192k'];
    }
  } else {
    g += `${cur}format=yuv420p[vout]`;
  }
  await ejecutar(ffmpeg, [
    ...entradas, ...extras, '-filter_complex', g, '-map', '[vout]', ...mapAudio,
    '-t', total.toFixed(3), '-r', String(FPS), '-c:v', 'libx264', ...(esFinal ? CODEC_FINAL : CODEC_INTERMEDIO), '-pix_fmt', 'yuv420p', salida,
  ]);
  return { archivo: salida, dur: total, entrada: items[0].entrada };
}

console.log('Paso 2/2: uniendo clips con transiciones...');
let nivel = plan.map((c) => ({ archivo: c.archivo, dur: c.dur, entrada: c.entrada }));
let ronda = 0;
while (nivel.length > GRUPO) {
  ronda++;
  const siguiente = [];
  for (let i = 0; i < nivel.length; i += GRUPO) {
    const grupo = nivel.slice(i, i + GRUPO);
    if (grupo.length === 1) { siguiente.push(grupo[0]); continue; }
    const destino = path.join(dirNiveles, `n${ronda}_${String(i / GRUPO).padStart(3, '0')}.mp4`);
    process.stdout.write(`\r  Ronda ${ronda}: grupo ${i / GRUPO + 1}/${Math.ceil(nivel.length / GRUPO)}   `);
    siguiente.push(await unir(grupo, destino, false));
  }
  nivel = siguiente;
}
const nombreSalida = (PREVIEW ? 'preview' : 'video') + (SOLO_BLOQUE ? `_bloque${SOLO_BLOQUE}` : '') + '.mp4';
const outPath = path.join(RAIZ, 'salida', nombreSalida);
process.stdout.write('\r  Ensamblado final (con fundido de entrada/salida y música)...   ');
const final = await unir(nivel, outPath, true);
console.log(`\n\n✔ Listo: ${outPath}\n  Duración real: ${formatoTiempo(final.dur)}  ·  Tiempo de proceso: ${((Date.now() - t0) / 60000).toFixed(1)} min`);
console.log('  Tip: "npm run limpiar" borra los archivos temporales de la carpeta "trabajo".');
