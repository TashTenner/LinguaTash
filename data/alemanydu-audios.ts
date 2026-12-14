/**
 * Audios de Alemán·y·Du, Primaria, curso 2026/2027.
 *
 * One audio per class, and that is the whole model. There is no cumulative
 * track and no separate songs track: when a class has a song, the song is
 * inside that class's own audio.
 *
 * There is no date here. The recording belongs to the class number and is
 * shared by every group; the date each group heard it belongs to the group.
 * See `alemanydu-grupos.ts`.
 *
 * Import this module from server components only. Anything handed to a client
 * component (the play all button) must be a narrowed object built here, never
 * a whole track, so that future internal fields cannot leak into the page
 * payload by accident.
 */

export type AudioTrack = {
  /** Class number, 1 to 32 */
  clase: number
  /** Short public title, shown to families. Spanish. */
  titulo: string
  /** One line of what this class covers. Spanish. */
  resumen: string
  /** Basename of the audio. Derived from the class number, so it is prefilled. */
  archivo: string
  /** Duration in seconds. 0 when not recorded. */
  duracion: number
  /** Controls playable vs pending state. */
  disponible: boolean
}

export type FraseTrack = {
  archivo: string
  /** Duration in seconds. 0 when not recorded. */
  duracion: number
  disponible: boolean
}

/**
 * Link the native player points at.
 *
 * The bucket is private and there is no public domain. Everything is served
 * from our own origin, which is why `media-src 'self'` is enough and there is
 * no CSP entry that can drift out of sync and kill playback in production.
 */
export const audioUrl = (basename: string) =>
  `/api/alemanydu/audio?file=${encodeURIComponent(basename)}`

/** Link the download button points at. Same bytes, saved instead of streamed. */
export const downloadUrl = (basename: string) =>
  `/api/alemanydu/download?file=${encodeURIComponent(basename)}`

/**
 * The 32 classes of the course, in order.
 *
 * `archivo` is already filled for every class, because the name follows from
 * the class number and the level. Publishing a week is therefore: upload `ayd_pre_a1_cNN.mp3`, then
 * fill `duracion`, write `titulo` and `resumen`, and flip `disponible` to true.
 */
export const clases: AudioTrack[] = [
  {
    clase: 1,
    titulo: 'Clase 1',
    resumen:
      'Saludos, el sonido de la hache, el tiempo que hace, las partes del cuerpo y las órdenes de movimiento.',
    archivo: 'ayd_pre_a1_c01.mp3',
    duracion: 279,
    disponible: true,
  },
  {
    clase: 2,
    titulo: 'Clase 2',
    resumen: 'Un sonido nuevo, la mano, y las órdenes en grupo.',
    archivo: 'ayd_pre_a1_c02.mp3',
    duracion: 191,
    disponible: true,
  },
  {
    clase: 3,
    titulo: 'Clase 3',
    resumen: 'Un sonido nuevo, las partes de la cara y el juego de escuchar si es uno o son dos.',
    archivo: 'ayd_pre_a1_c03.mp3',
    duracion: 349,
    disponible: true,
  },
  {
    clase: 4,
    titulo: 'Clase 4',
    resumen:
      'Pedir el turno, un sonido nuevo, el brazo y la pierna, y órdenes para las manos y la lengua.',
    archivo: 'ayd_pre_a1_c04.mp3',
    duracion: 402,
    disponible: true,
  },
  {
    clase: 5,
    titulo: 'Clase 5',
    resumen:
      'Un sonido nuevo, los colores, preguntar y contestar que sí o que no, y más órdenes para el cuerpo.',
    archivo: 'ayd_pre_a1_c05.mp3',
    duracion: 280,
    disponible: true,
  },
  {
    clase: 6,
    titulo: 'Clase 6',
    resumen:
      'Un repaso que cierra la primera etapa: el cuerpo y sus plurales, los colores, las vocales largas y las cortas, y las órdenes.',
    archivo: 'ayd_pre_a1_c06.mp3',
    duracion: 342,
    disponible: true,
  },
  {
    clase: 7,
    titulo: 'Clase 7',
    resumen:
      'Los números del uno al diez, el primer vehículo de la bolsa y un sonido nuevo que se hace con los labios como para dar un beso.',
    archivo: 'ayd_pre_a1_c07.mp3',
    duracion: 312,
    disponible: true,
  },
  {
    clase: 8,
    titulo: 'Clase 8',
    resumen:
      'Contamos hasta doce, aprendimos una rima alemana con los números y salió el segundo vehículo de la bolsa.',
    archivo: 'ayd_pre_a1_c08.mp3',
    duracion: 430,
    disponible: true,
  },
  {
    clase: 9,
    titulo: 'Clase 9',
    resumen:
      'Contar del trece al veinte, los dos sonidos que el alemán comparte con el castellano, el tren, y las cuatro cosas del aula.',
    archivo: 'ayd_pre_a1_c09.mp3',
    duracion: 444,
    disponible: true,
  },
  {
    clase: 10,
    titulo: 'Clase 10',
    resumen:
      'Dónde están las cosas, cerca y lejos, los cuatro vehículos en singular y en plural, y las órdenes de encender la luz y abrir la puerta.',
    archivo: 'ayd_pre_a1_c10.mp3',
    duracion: 247,
    disponible: true,
  },
  {
    clase: 11,
    titulo: 'Clase 11',
    resumen:
      'Los números hasta el treinta, los dientes, las ocho palabras del aula y los cinco vehículos.',
    archivo: 'ayd_pre_a1_c11.mp3',
    duracion: 445,
    disponible: true,
  },
  {
    clase: 12,
    titulo: 'Clase 12',
    resumen:
      'Las palabras de la familia, los números hasta el treinta y todo lo del aula en singular y en plural.',
    archivo: 'ayd_pre_a1_c12.mp3',
    duracion: 411,
    disponible: true,
  },
  {
    clase: 13,
    titulo: 'Clase 13',
    resumen: '',
    archivo: 'ayd_pre_a1_c13.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 14,
    titulo: 'Clase 14',
    resumen: '',
    archivo: 'ayd_pre_a1_c14.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 15,
    titulo: 'Clase 15',
    resumen: '',
    archivo: 'ayd_pre_a1_c15.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 16,
    titulo: 'Clase 16',
    resumen: '',
    archivo: 'ayd_pre_a1_c16.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 17,
    titulo: 'Clase 17',
    resumen: '',
    archivo: 'ayd_pre_a1_c17.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 18,
    titulo: 'Clase 18',
    resumen: '',
    archivo: 'ayd_pre_a1_c18.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 19,
    titulo: 'Clase 19',
    resumen: '',
    archivo: 'ayd_pre_a1_c19.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 20,
    titulo: 'Clase 20',
    resumen: '',
    archivo: 'ayd_pre_a1_c20.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 21,
    titulo: 'Clase 21',
    resumen: '',
    archivo: 'ayd_pre_a1_c21.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 22,
    titulo: 'Clase 22',
    resumen: '',
    archivo: 'ayd_pre_a1_c22.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 23,
    titulo: 'Clase 23',
    resumen: '',
    archivo: 'ayd_pre_a1_c23.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 24,
    titulo: 'Clase 24',
    resumen: '',
    archivo: 'ayd_pre_a1_c24.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 25,
    titulo: 'Clase 25',
    resumen: '',
    archivo: 'ayd_pre_a1_c25.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 26,
    titulo: 'Clase 26',
    resumen: '',
    archivo: 'ayd_pre_a1_c26.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 27,
    titulo: 'Clase 27',
    resumen: '',
    archivo: 'ayd_pre_a1_c27.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 28,
    titulo: 'Clase 28',
    resumen: '',
    archivo: 'ayd_pre_a1_c28.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 29,
    titulo: 'Clase 29',
    resumen: '',
    archivo: 'ayd_pre_a1_c29.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 30,
    titulo: 'Clase 30',
    resumen: '',
    archivo: 'ayd_pre_a1_c30.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 31,
    titulo: 'Clase 31',
    resumen: '',
    archivo: 'ayd_pre_a1_c31.mp3',
    duracion: 0,
    disponible: false,
  },
  {
    clase: 32,
    titulo: 'Clase 32',
    resumen: '',
    archivo: 'ayd_pre_a1_c32.mp3',
    duracion: 0,
    disponible: false,
  },
  // La 33 solo la alcanza el grupo del miércoles, que tiene una clase más que
  // el del lunes. Grabada una vez, sirve también para cursos futuros de 33.
  {
    clase: 33,
    titulo: 'Clase 33',
    resumen: '',
    archivo: 'ayd_pre_a1_c33.mp3',
    duracion: 0,
    disponible: false,
  },
]

/**
 * The phrase parents play on the familias page.
 *
 * It is audio and not text on purpose: a Spanish reading parent looking at
 * `Wo ist der Kopf?` will say it with Spanish vowels, which is the exact thing
 * the course is trying to avoid. The child hears it in Tash's voice instead.
 */
/**
 * Un audio que no es una clase.
 *
 * Es repertorio, no recorrido. Las canciones de una fiesta las cantan los dos
 * grupos, vuelven el noviembre siguiente y no pertenecen a la clase 8 de
 * nadie. Con número quedarían atadas a un grupo y a un año, y la secuencia de
 * pistas dejaría de ser la secuencia del curso. Por eso van aparte de la lista
 * numerada.
 *
 * Se escucha **dentro de la tarjeta de la clase en la que ese grupo lo cantó**,
 * que es cosa del grupo y no de la grabación: el lunes en la 8, el miércoles en
 * la 5. De ahí sale gratis cuándo aparece, porque esa tarjeta ya sabe su fecha.
 * Fuera de «Reproducir todo», eso sí, que recorre el curso en orden.
 */
export type AudioSuelto = {
  /** Con este id un grupo dice desde cuándo lo tiene. Ver `sueltos` en el grupo. */
  id: string
  /** Para la pantalla de bloqueo y los lectores de pantalla. */
  titulo: string
  /** Lo que se lee encima de los controles, dentro de la tarjeta de la clase. */
  etiqueta: string
  resumen: string
  archivo: string
  duracion: number
  disponible: boolean
}

export const sueltos: AudioSuelto[] = [
  {
    id: 'sankt-martin',
    titulo: 'Las canciones de San Martín',
    etiqueta: 'Las canciones',
    resumen:
      'Las dos canciones de la fiesta alemana de los faroles, para cantar en casa y en el desfile.',
    archivo: 'ayd_sankt_martin.mp3',
    duracion: 224,
    disponible: true,
  },
  {
    id: 'weihnachten',
    titulo: 'La canción de Navidad',
    etiqueta: 'La canción',
    resumen:
      'Una canción de Navidad tradicional alemana, para cantar en casa durante las vacaciones.',
    archivo: 'ayd_weihnachten.mp3',
    duracion: 107,
    disponible: true,
  },
]

export const frasePrueba: FraseTrack = {
  archivo: 'ayd_frase_prueba.mp3',
  duracion: 12,
  disponible: true,
}
