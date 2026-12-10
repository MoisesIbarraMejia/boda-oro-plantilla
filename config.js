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
    subtitulo: '{dias} días eligiéndose el uno al otro',
  },

  // ---- Formato del video --------------------------------------------
  video: { ancho: 1920, alto: 1080, fps: 30 },

  // ---- Carpetas de fotos --------------------------------------------
  carpetaPrueba: 'fotos-prueba',  // fotos de relleno (las crea `npm run fotos-prueba`)
  carpetaReal: 'fotos',           // tus fotos reales (comandos "real:...")

  // ---- Fechas (para los textos automáticos {anios} y {dias}) ----------
  fechaBoda: '1976-06-12',          // AAAA-MM-DD  <- pon la fecha real de la boda original
  fechaCelebracion: '2026-06-12',   // AAAA-MM-DD  <- fecha de la cena / celebración

  // ---- Ritmo y movimiento -------------------------------------------
  transicion: { nombre: 'fade', segundos: 1 },  // duración (segundos) y transición de respaldo
  // Las fotos van rotando por esta lista (casi todo suave, con algún barrido ligero):
  transicionesFotos: ['fade', 'dissolve', 'fade', 'smoothleft', 'fade', 'smoothright'],
  transicionCapitulo: 'fadeblack',  // al entrar y salir de cada título de capítulo
  segundosFrase: 5,                 // duración de las pantallas de frase entre fotos
  fundidoFinal: 3,                  // segundos de fundido a negro al terminar
  zoom: 0.08,                     // intensidad del movimiento (0.08 = 8 %)                     // 0.08 = acercamiento de 8 % durante la foto (efecto Ken Burns suave)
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
  // estilo (opcional) -> 'sepia' | 'bn' | 'calido'  (color de época para fotos antiguas)
  // frases (opcional)  -> { 12: 'texto' } muestra esa frase después de la foto número 12 del bloque
  bloques: [
    { carpeta: '01_ANTES',                titulo: 'Antes de nosotros',  subtitulo: 'Dos historias que aún no se cruzaban', minutos: 3.0,  segPorFoto: 4.5, estilo: 'sepia',
      frases: { 14: 'Antes de conocerse, la vida ya los estaba\npreparando el uno para el otro.' } },
    { carpeta: '02_BODA_CIVIL',           titulo: 'El día del sí',      subtitulo: 'La boda civil',                         minutos: 2.5,  segPorFoto: 4.5, estilo: 'sepia',
      frases: { 16: 'Dijeron «sí» sin saber todo lo que vendría.\nY aun así, lo volverían a decir.' } },
    { carpeta: '03_DESPUES_BODA_CIVIL',   titulo: 'Comenzando juntos',  subtitulo: 'Los primeros pasos',                    minutos: 3.0,  segPorFoto: 4.5, estilo: 'calido',
      frases: { 18: 'No tenían mucho.\nTenían todo lo que importaba: tenerse.' } },
    { carpeta: '04_BODA_IGLESIA',         titulo: 'Ante Dios',          subtitulo: 'La boda por la iglesia',                minutos: 3.5,  segPorFoto: 5.0, estilo: 'calido',
      frases: { 20: 'Prometieron amarse en lo bueno y en lo malo.\nCumplieron cada palabra.' } },
    { carpeta: '05_DESPUES_BODA_IGLESIA', titulo: 'Construyendo hogar', subtitulo: 'Años de trabajo y de risas',            minutos: 3.5,  segPorFoto: 4.5,
      frases: { 22: 'No siempre fue fácil.\nPero siempre fue juntos.' } },
    { carpeta: '06_HIJOS',                titulo: 'Nuestra familia',    subtitulo: 'Lo más valioso que construimos',        minutos: 3.75, segPorFoto: 4.5,
      frases: { 25: 'Lo que construyeron no se mide en años,\nsino en las personas que hoy los abrazan.', 45: 'Gracias por enseñarnos que el amor\nse elige todos los días.' } },
  ],
};
