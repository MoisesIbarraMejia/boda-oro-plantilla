// =====================================================================
//  CONFIGURACIÓN DEL VIDEO — aquí cambias todo sin tocar el código
// =====================================================================

export default {
  // ---- Datos de la pareja (aparecen en los títulos) ------------------
  portada: {
    titulo: 'Bodas de Oro',
    subtitulo: 'Nombre y Nombre  ·  50 años juntos',   // <- pon aquí los nombres reales
  },
  cierre: {
    titulo: 'Gracias por 50 años',
    subtitulo: 'Con todo nuestro amor',
  },

  // ---- Formato del video --------------------------------------------
  video: { ancho: 1920, alto: 1080, fps: 30 },

  // ---- Carpetas de fotos --------------------------------------------
  carpetaPrueba: 'fotos-prueba',  // fotos de relleno (las crea `npm run fotos-prueba`)
  carpetaReal: 'fotos',           // tus fotos reales (comandos "real:...")

  // ---- Ritmo y movimiento -------------------------------------------
  transicion: { nombre: 'fade', segundos: 1 },  // otras: 'fadeblack', 'dissolve', 'smoothleft', 'circleopen'...
  zoom: 0.08,                     // 0.08 = acercamiento de 8 % durante la foto (efecto Ken Burns suave)
  segundosTituloBloque: 4,        // duración de cada pantalla de título de capítulo
  segundosPortada: 6,
  segundosCierre: 6,

  // ---- Tipografía de los títulos ------------------------------------
  // Puedes poner otro .ttf en la carpeta /fuentes y cambiar esta ruta.
  fuente: 'fuentes/PlayfairDisplay.ttf',

  // ---- Música (opcional) --------------------------------------------
  // Si hay un .mp3/.wav/.m4a en /musica se usa el primero (orden alfabético).
  // Para uno específico: musicaArchivo: 'musica/mi-cancion.mp3'
  musicaArchivo: null,

  // ---- Colores de los títulos ----------------------------------------
  colores: {
    fondo: '#3a2a10',     // centro del fondo (se oscurece hacia las orillas)
    texto: '#f3d98b',     // dorado suave
    subtexto: '#fff6df',
  },

  // ---- Los bloques, en orden -----------------------------------------
  // carpeta    -> nombre EXACTO de la carpeta de fotos
  // titulo     -> texto de la pantalla de capítulo
  // subtitulo  -> texto pequeño debajo (época, frase, etc.)
  // minutos    -> duración deseada del bloque (calcula cuántas fotos de prueba bajar)
  // segPorFoto -> segundos que se ve cada foto (4 a 5 recomendado)
  bloques: [
    { carpeta: '01_ANTES',                titulo: 'Antes de nosotros',  subtitulo: 'Dos historias que aún no se cruzaban', minutos: 3.0,  segPorFoto: 4.5 },
    { carpeta: '02_BODA_CIVIL',           titulo: 'El día del sí',      subtitulo: 'La boda civil',                         minutos: 2.5,  segPorFoto: 4.5 },
    { carpeta: '03_DESPUES_BODA_CIVIL',   titulo: 'Comenzando juntos',  subtitulo: 'Los primeros pasos',                    minutos: 3.0,  segPorFoto: 4.5 },
    { carpeta: '04_BODA_IGLESIA',         titulo: 'Ante Dios',          subtitulo: 'La boda por la iglesia',                minutos: 3.5,  segPorFoto: 5.0 },
    { carpeta: '05_DESPUES_BODA_IGLESIA', titulo: 'Construyendo hogar', subtitulo: 'Años de trabajo y de risas',            minutos: 3.5,  segPorFoto: 4.5 },
    { carpeta: '06_HIJOS',                titulo: 'Nuestra familia',    subtitulo: 'Lo más valioso que construimos',        minutos: 3.75, segPorFoto: 4.5 },
  ],
};
