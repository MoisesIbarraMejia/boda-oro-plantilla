// Crea las 6 carpetas con fotos de relleno.
//   npm run fotos-prueba                -> las descarga de picsum.photos (necesita internet)
//   npm run fotos-prueba -- --offline   -> genera imágenes sintéticas con ffmpeg (sin internet)
import fs from 'node:fs';
import path from 'node:path';
import config from '../config.js';
import { RAIZ, localizarFfmpeg, ejecutar } from './utiles.js';

const OFFLINE = process.argv.includes('--offline');
const CONCURRENCIA = 4;
const REINTENTOS = 3;

// 3 de cada 4 fotos horizontales (4:3, como las fotos impresas) y 1 vertical,
// para probar cómo se ven las fotos verticales en pantalla 16:9.
const tamano = (i) => (i % 4 === 3 ? { w: 1200, h: 1600 } : { w: 1600, h: 1200 });

async function descargar(url, destino) {
  for (let intento = 1; intento <= REINTENTOS; intento++) {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      fs.writeFileSync(destino, Buffer.from(await res.arrayBuffer()));
      return;
    } catch (err) {
      if (intento === REINTENTOS) throw err;
      await new Promise((r) => setTimeout(r, 800 * intento));
    }
  }
}

const ffmpeg = OFFLINE ? await localizarFfmpeg() : null;
const base = path.join(RAIZ, config.carpetaPrueba);
const tareas = [];
let total = 0;

for (const [b, bloque] of config.bloques.entries()) {
  const carpeta = path.join(base, bloque.carpeta);
  fs.mkdirSync(carpeta, { recursive: true });
  const cantidad = Math.round((bloque.minutos * 60) / bloque.segPorFoto);
  total += cantidad;
  for (let i = 0; i < cantidad; i++) {
    const destino = path.join(carpeta, String(i + 1).padStart(3, '0') + '.jpg');
    if (fs.existsSync(destino) && fs.statSync(destino).size > 0) continue; // ya estaba (reanuda)
    const { w, h } = tamano(i);
    tareas.push(async () => {
      if (OFFLINE) await ejecutar(ffmpeg, ['-f', 'lavfi', '-i', `testsrc2=s=${w}x${h}:r=1`, '-frames:v', '1', '-q:v', '3', destino]);
      else await descargar(`https://picsum.photos/seed/boda-${b}-${i}/${w}/${h}.jpg`, destino);
      process.stdout.write('.');
    });
  }
}

console.log(`Fotos de prueba (${OFFLINE ? 'sintéticas' : 'picsum.photos'}): ${total} en total, ${tareas.length} por crear...`);
let sig = 0;
await Promise.all(Array.from({ length: CONCURRENCIA }, async () => { while (sig < tareas.length) await tareas[sig++](); }));
console.log(`\n✔ Listo. Carpetas creadas en: ${base}`);
