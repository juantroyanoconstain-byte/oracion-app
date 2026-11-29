// Procedencia de cada dato que muestra la app (sello que acompaña a cada texto, cita o enlace)
import { ENLACES } from './config.js'

export const SELLOS = {
  calculado: { texto: 'Calculado', tono: 'calc', ayuda: 'Calculado en tu teléfono con las normas del calendario litúrgico y el calendario propio de Colombia. Verifícalo con el Ordo.' },
  ordo: { texto: 'Ordo colombiano', tono: 'ordo', ayuda: 'Tomado de tu archivo del Ordo de la Conferencia Episcopal de Colombia.' },
  ordoOtroAnio: { texto: 'Ordo · mismo día litúrgico', tono: 'ordo', ayuda: 'Citas del Ordo de otro año para el mismo día litúrgico. Estas lecturas no cambian de un año a otro, pero conviene confirmarlas con el Ordo del año.' },
  leccionario: { texto: 'Leccionario · tabla de referencia', tono: 'ref', ayuda: 'Citas del Leccionario de la Misa (Ordo Lectionum Missae, 1981) según las tablas del P. Felix Just, S.J. (catholic-resources.org), edición de EE. UU. En Colombia pueden cambiar algunos versículos: verifícalas con el Ordo.' },
  santaSede: { texto: 'Santa Sede', tono: 'oficial', ayuda: 'Documento oficial publicado por la Santa Sede (vatican.va).' },
  cee: { texto: 'Biblia de la CEE', tono: 'oficial', ayuda: 'Sagrada Biblia, versión oficial de la Conferencia Episcopal Española, abierta desde su sitio web. La app no guarda el texto.' },
  redPapa: { texto: 'Red Mundial de Oración del Papa', tono: 'oficial', ayuda: 'Intenciones confiadas por el Santo Padre a su Red Mundial de Oración (popesprayer.va).' },
  tradicion: { texto: 'Tradición de la Iglesia', tono: 'oficial', ayuda: 'Práctica de oración transmitida por la Iglesia; la app solo ofrece una guía breve con su fuente.' },
  tuyo: { texto: 'Tuyo', tono: 'tuyo', ayuda: 'Lo escribiste tú. Solo está en este teléfono y en las copias que guardes.' },
}

// Registro de fuentes que se muestra en Ajustes › Fuentes
export const FUENTES = [
  {
    titulo: 'Calendario litúrgico de Colombia', sello: 'calculado',
    detalle: 'Se calcula en el teléfono con las Normas universales sobre el año litúrgico y el calendario (tabla de precedencia), el Calendario Romano General y el Calendario Litúrgico Propio de Colombia (CEC, 2023). En Colombia la Exaltación de la Santa Cruz es fiesta el 3 de mayo, por eso los santos Felipe y Santiago pasan al 4 de mayo, y el 14 de septiembre es feria (Calendario Propio de Colombia confirmado por la Santa Sede, Prot. N. 190/23; Ordo y Evangelio del día de la CEC). Incluye la memoria libre de san Juan Enrique Newman (9 de octubre), inscrita por decreto del Dicasterio para el Culto Divino del 9 de noviembre de 2025. Se cotejó día por día con el Ordo 2025-2026: coinciden la semana, el salterio y la celebración de los 364 días; solo difieren dos encabezados del Ordo (11 de abril: «Rojo [sic]» en la octava de Pascua; 3 de mayo: «Fiesta · Rojo» en un domingo de Pascua cuya Misa y Oficio son del domingo). Días de precepto: todos los domingos, el 1 de enero, el 8 y el 25 de diciembre; la Misa de la tarde anterior también cumple el precepto (CEC, Instrucción pastoral de 1983, n. 3.1, aprobada por la Santa Sede; CIC c. 1246 y 1248).',
    enlaces: [['Ordo Colombiano (CEC)', ENLACES.ordoInfo], ['Calendario Propio de Colombia (CEC, 2023)', ENLACES.calendarioPropio], ['Días de precepto (CEC, 1983)', ENLACES.preceptoCEC]],
  },
  {
    titulo: 'Citas de las lecturas de la Misa (2026-2027)', sello: 'leccionario',
    detalle: 'Ciclo dominical B y año ferial I. Las citas se tomaron de las tablas del Leccionario del P. Felix Just, S.J., que permite su uso sin ánimo de lucro citando al autor («Material provided by Rev. Felix Just, S.J., at https://catholic-resources.org»). Se adaptaron al calendario de Colombia y a la numeración de los salmos del Ordo, por ejemplo Sal 122(121). En un control con 77 citas de las páginas en español de la Conferencia de Obispos de EE. UU. coincidieron 75; las otras 2 corresponden a Santa Rosa de Lima, que en Colombia es fiesta con lecturas propias. Cuando importes tu Ordo, la app usa sus citas.',
    enlaces: [['Tablas del Leccionario (F. Just, S.J.)', ENLACES.tablasLeccionario]],
  },
  {
    titulo: 'Sagrada Biblia', sello: 'cee',
    detalle: 'Las citas abren la Sagrada Biblia, versión oficial de la Conferencia Episcopal Española, en su sitio web. Los Leccionarios de la Misa en Colombia toman su texto bíblico de esta traducción, adaptada al uso colombiano («ustedes» en lugar de «vosotros» y algunas palabras): los obispos de Colombia aprobaron la adaptación en 2013 y la Santa Sede la confirmó en 2015. Por eso lo que se proclama en Misa puede variar un poco en esas formas y en los estribillos de los salmos. La app no guarda el texto bíblico. Si la Conferencia Episcopal da permiso, se podrá guardar en el teléfono para leer sin conexión. Mientras tanto, sin conexión puedes leer las citas en tu Biblia impresa.',
    enlaces: [['Biblia de la CEE', ENLACES.bibliaCEE], ['El texto bíblico de los Leccionarios en Colombia (CEC)', ENLACES.leccionarioCEC]],
  },
  {
    titulo: 'El Catecismo de cada domingo', sello: 'santaSede',
    detalle: 'Números del Catecismo de la Iglesia Católica que el Directorio Homilético (Congregación para el Culto Divino, 2014, Apéndice I) relaciona con cada domingo y solemnidad. La app guarda solo los números; el texto se abre en vatican.va. En el PDF en español hay erratas evidentes de números (por ejemplo «2846-2949», cuando el Catecismo termina en el n. 2865); se corrigieron según el tema que indica el propio Directorio.',
    enlaces: [['Directorio Homilético', ENLACES.directorioHomiletico], ['Catecismo en vatican.va', ENLACES.catecismo]],
  },
  {
    titulo: 'Intenciones de oración del Papa', sello: 'redPapa',
    detalle: 'Intenciones mensuales confiadas por el Papa León XIV a su Red Mundial de Oración para 2026 y 2027, tomadas literalmente de sus documentos oficiales en español.',
    enlaces: [['Red Mundial de Oración del Papa', ENLACES.redOracionPapa]],
  },
  {
    titulo: 'Examen de la noche', sello: 'tradicion',
    detalle: 'Los cinco puntos del examen general de San Ignacio de Loyola (Ejercicios Espirituales, n. 43), en su orden. La guía de cada paso es una adaptación breve de la app, no una cita literal.',
    enlaces: [],
  },
  {
    titulo: 'Lectio divina', sello: 'santaSede',
    detalle: 'Los pasos y sus preguntas, citados de la exhortación apostólica Verbum Domini de Benedicto XVI (2010), n. 87.',
    enlaces: [['Verbum Domini en vatican.va', ENLACES.verbumDomini]],
  },
  {
    titulo: 'Liturgia de las Horas', sello: 'tradicion',
    detalle: 'La app indica qué Hora toca según la hora de Bogotá, con horarios que puedes cambiar, y te lleva a ePrex para rezarla. ePrex es una app de terceros.',
    enlaces: [['ePrex en Google Play', ENLACES.eprexTienda]],
  },
]
