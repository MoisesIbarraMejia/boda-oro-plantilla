// Funciones compartidas por los scripts.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const EXT_FOTO = /\.(jpe?g|png|webp)$/i;
export const EXT_AUDIO = /\.(mp3|wav|m4a|aac|ogg|flac)$/i;

export function fotosDeCarpeta(carpetaAbs) {
  if (!fs.existsSync(carpetaAbs)) return null;
  return fs
    .readdirSync(carpetaAbs)
    .filter((f) => EXT_FOTO.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    .map((f) => path.join(carpetaAbs, f));
}

export function formatoTiempo(segundos) {
  const s = Math.round(segundos);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------- ffmpeg ----------
// Orden de búsqueda: variable FFMPEG_PATH -> paquete ffmpeg-static -> "ffmpeg" del sistema.
export async function localizarFfmpeg() {
  const candidatos = [];
  if (process.env.FFMPEG_PATH) candidatos.push(process.env.FFMPEG_PATH);
  try {
    const mod = await import('ffmpeg-static');
    if (mod.default) candidatos.push(mod.default);
  } catch { /* no instalado */ }
  candidatos.push('ffmpeg');

  for (const c of candidatos) {
    const r = spawnSync(c, ['-hide_banner', '-version'], { encoding: 'utf8' });
    if (r.status === 0) {
      const f = spawnSync(c, ['-hide_banner', '-filters'], { encoding: 'utf8' }).stdout || '';
      const e = spawnSync(c, ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout || '';
      const faltan = [];
      for (const filtro of ['xfade', 'zoompan']) if (!new RegExp(`\\s${filtro}\\s`).test(f)) faltan.push(`filtro ${filtro}`);
      if (!/libx264/.test(e)) faltan.push('codec libx264');
      if (faltan.length) { console.warn(`⚠ ${c} no tiene: ${faltan.join(', ')}. Probando otro ffmpeg...`); continue; }
      return c;
    }
  }
  throw new Error('No encontré un ffmpeg utilizable. Corre "npm install" de nuevo o define FFMPEG_PATH.');
}

export function ejecutar(ffmpeg, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', ...args], { cwd: RAIZ });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg falló (código ${code}):\n${err.slice(-1500)}`))));
  });
}
