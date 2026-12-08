// Borra la carpeta temporal "trabajo" (clips intermedios, ~1-2 GB en el video completo).
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './utiles.js';
fs.rmSync(path.join(RAIZ, 'trabajo'), { recursive: true, force: true });
console.log('✔ Carpeta "trabajo" eliminada. (Tu video en /salida no se toca.)');
