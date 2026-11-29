// Configuración general. El nombre de la app está solo aquí y en manifest.webmanifest (puede cambiar).
export const APP = {
  nombre: 'Orar y Amar',
  version: '0.1.2',
  fechaVersion: '2026-11-29',
  zona: 'America/Bogota',
}

// Enlaces externos (solo se abren cuando la persona los toca)
export const ENLACES = {
  bibliaCEE: 'https://www.conferenciaepiscopal.es/biblia/',
  ordoWeb: 'https://web-ordo-colombiano.cec.org.co/',
  ordoInfo: 'https://ordocolombia.cec.org.co/',
  catecismo: 'https://www.vatican.va/archive/catechism_sp/index_sp.html',
  catecismoPagina: 'https://www.vatican.va/archive/catechism_sp/',
  directorioHomiletico: 'https://www.vatican.va/roman_curia/congregations/ccdds/documents/rc_con_ccdds_doc_20140629_direttorio-omiletico_sp.pdf',
  verbumDomini: 'https://www.vatican.va/content/benedict-xvi/es/apost_exhortations/documents/hf_ben-xvi_exh_20100930_verbum-domini.html',
  redOracionPapa: 'https://www.popesprayer.va/es/',
  // ePrex en Android: se intenta abrir la app; si no se puede, se abre su ficha en Google Play
  eprex: 'intent://#Intent;package=com.eprex.lo.es;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.eprex.lo.es;end',
  eprexTienda: 'https://play.google.com/store/apps/details?id=com.eprex.lo.es',
  tablasLeccionario: 'https://catholic-resources.org/Lectionary/',
  calendarioPropio: 'https://www.cec.org.co/sistema-informativo/mar-adentro-blog/nueva-edicion-del-calendario-liturgico-propio-de-colombia',
  preceptoCEC: 'https://www.cec.org.co/sites/default/files/WEB_CEC/Documentos/Asamblea-Plenaria/1983/Instrucci%C3%B3n%20pastoral%20con%20ocasi%C3%B3n%20del%20nuevo%20calendario%20de%20d%C3%ADas%20festivos%20religiosos%20en%20colombia%20-%201983.pdf',
  leccionarioCEC: 'https://www.cec.org.co/sistema-informativo/mar-adentro-blog/el-leccionario-propio-de-los-santos-y-misas-comunes',
}

// Novedades de cada versión (se muestran en Ajustes)
export const NOVEDADES = [
  {
    version: '0.1.2', fecha: '2026-11-29', cambios: [
      'Calendario de Colombia: la Exaltación de la Santa Cruz es el 3 de mayo y el 14 de septiembre es feria.',
      'Días de precepto según la norma de la Conferencia Episcopal: domingos, 1 de enero, 8 y 25 de diciembre.',
      'En las fiestas del Señor entre semana, la app indica que se escoge una de las dos lecturas.',
      'Texto de fuentes más preciso sobre la traducción bíblica de los Leccionarios en Colombia.',
    ],
  },
  {
    version: '0.1.1', fecha: '2026-11-29', cambios: [
      'Corregidas las lecturas de San José (19 de marzo) y de la Anunciación (trasladada al 5 de abril de 2027).',
      'Las memorias obligatorias con lecturas propias las muestran primero.',
      'Añadida la memoria libre de san Juan Enrique Newman (9 de octubre).',
      'El Miércoles de Ceniza y la Semana Santa ya no muestran conmemoraciones.',
      'Corregidas erratas de números del Catecismo que vienen en el PDF del Directorio Homilético.',
      'Hoy se actualiza al volver a la app; la lectio guarda lo escrito aunque salgas enseguida.',
      'Mejoras de seguridad al restaurar copias, de accesibilidad y de contraste.',
    ],
  },
  {
    version: '0.1.0', fecha: '2026-11-29', cambios: [
      'Pantalla Hoy con el día litúrgico de Colombia calculado en el teléfono.',
      'Citas de las lecturas de cada día del año litúrgico 2026-2027 (ciclo B, año I).',
      'Citas que abren la Biblia de la Conferencia Episcopal Española dentro de la app (con conexión).',
      'El Catecismo de cada domingo según el Directorio Homilético.',
      'Intención de oración del Papa de cada mes.',
      'La Hora que toca según la hora de Bogotá, con acceso a ePrex.',
      'Examen de la noche y lectio divina del Evangelio del día, con cuaderno personal.',
      'Importar tu Ordo en Markdown y comparar sus datos con el calendario calculado.',
      'Copia de seguridad en un archivo, que puedes proteger con una frase.',
      'Funciona sin conexión una vez instalada.',
    ],
  },
]
