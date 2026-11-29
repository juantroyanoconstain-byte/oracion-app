// Citas bíblicas: reconoce citas al estilo del Ordo colombiano («1Co 1,3-9», «Sal 122(121),1-2.4-5»)
// y las convierte en enlaces a la Sagrada Biblia de la Conferencia Episcopal Española (versión oficial),
// que es la traducción que usa el Leccionario en Colombia. Aquí no se guarda ningún texto bíblico.
import { ENLACES } from './config.js'

// Sigla -> [nombre del libro, página en la web de la CEE]
export const LIBROS = {
  Gn: ['Génesis', 'genesis'], Éx: ['Éxodo', 'exodo'], Ex: ['Éxodo', 'exodo'], Lv: ['Levítico', 'levitico'], Nm: ['Números', 'numeros'],
  Dt: ['Deuteronomio', 'deuteronomio'], Jos: ['Josué', 'josue'], Jc: ['Jueces', 'jueces'], Jue: ['Jueces', 'jueces'], Rt: ['Rut', 'rut'],
  '1S': ['1 Samuel', '1-samuel'], '2S': ['2 Samuel', '2-samuel'], '1R': ['1 Reyes', '1-reyes'], '2R': ['2 Reyes', '2-reyes'],
  '1Cro': ['1 Crónicas', '1-cronicas'], '2Cro': ['2 Crónicas', '2-cronicas'], Esd: ['Esdras', 'esdras'], Ne: ['Nehemías', 'nehemias'],
  Tb: ['Tobías', 'tobias'], Jdt: ['Judit', 'judit'], Est: ['Ester', 'ester'], '1M': ['1 Macabeos', '1-macabeos'], '2M': ['2 Macabeos', '2-macabeos'],
  Jb: ['Job', 'job'], Sal: ['Salmos', 'salmos'], Pr: ['Proverbios', 'proverbios'], Qo: ['Eclesiastés (Qohélet)', 'eclesiastes'],
  Ct: ['Cantar de los Cantares', 'cantar-de-los-cantares'], Sb: ['Sabiduría', 'sabiduria'], Sir: ['Eclesiástico (Sirácida)', 'eclesiastico'],
  Si: ['Eclesiástico (Sirácida)', 'eclesiastico'], Is: ['Isaías', 'isaias'], Jr: ['Jeremías', 'jeremias'], Lm: ['Lamentaciones', 'lamentaciones'],
  Ba: ['Baruc', 'baruc'], Ez: ['Ezequiel', 'ezequiel'], Dn: ['Daniel', 'daniel'], Os: ['Oseas', 'oseas'], Jl: ['Joel', 'joel'],
  Am: ['Amós', 'amos'], Ab: ['Abdías', 'abdias'], Jon: ['Jonás', 'jonas'], Mi: ['Miqueas', 'miqueas'], Na: ['Nahún', 'nahun'],
  Ha: ['Habacuc', 'habacuc'], So: ['Sofonías', 'sofonias'], Ag: ['Ageo', 'ageo'], Za: ['Zacarías', 'zacarias'], Ml: ['Malaquías', 'malaquias'],
  Mt: ['Mateo', 'mateo'], Mc: ['Marcos', 'marcos'], Lc: ['Lucas', 'lucas'], Jn: ['Juan', 'juan'], Hch: ['Hechos de los Apóstoles', 'hechos-de-los-apostoles'],
  Rm: ['Romanos', 'romanos'], '1Co': ['1 Corintios', '1-corintios'], '2Co': ['2 Corintios', '2-corintios'], Ga: ['Gálatas', 'galatas'],
  Ef: ['Efesios', 'efesios'], Flp: ['Filipenses', 'filipenses'], Col: ['Colosenses', 'colosenses'], '1Ts': ['1 Tesalonicenses', '1-tesalonicenses'],
  '2Ts': ['2 Tesalonicenses', '2-tesalonicenses'], '1Tm': ['1 Timoteo', '1-timoteo'], '2Tm': ['2 Timoteo', '2-timoteo'], Tt: ['Tito', 'tito'],
  Flm: ['Filemón', 'filemon'], Hb: ['Hebreos', 'hebreos'], St: ['Santiago', 'santiago'], '1P': ['1 Pedro', '1-pedro'], '2P': ['2 Pedro', '2-pedro'],
  '1Jn': ['1 Juan', 'juan-cartas-1-3'], '2Jn': ['2 Juan', 'juan-cartas-1-3'], '3Jn': ['3 Juan', 'juan-cartas-1-3'], Jds: ['Judas', 'judas'],
  Ap: ['Apocalipsis', 'apocalipsis'],
}
// Variantes que aparecen en algunos textos
const VARIANTES = { Gen: 'Gn', '1 Sam': '1S', '2 Sam': '2S', '1 R': '1R', '2 R': '2R', '1 Cor': '1Co', '2 Cor': '2Co', '1 Co': '1Co', '2 Co': '2Co', '1 Jn': '1Jn', '1 P': '1P', '2 P': '2P', '1 Ts': '1Ts', '2 Ts': '2Ts', '1 Tm': '1Tm', '2 Tm': '2Tm', '1 M': '1M', '2 M': '2M', '1 Cro': '1Cro', '2 Cro': '2Cro', 'Hech': 'Hch', Rom: 'Rm', Ecl: 'Qo' }

const SIGLAS = Object.keys(LIBROS).concat(Object.keys(VARIANTES)).sort((a, b) => b.length - a.length)
const RE_CITA = new RegExp('^\\s*(' + SIGLAS.map(s => s.replace(/ /g, '\\s?')).join('|') + ')\\s*(\\d+)')

// Ancla del capítulo en la página de la CEE. Los salmos llevan además la numeración griega: «cap23 (22)»
function anclaSalmo(n) {
  if (n <= 9 || n >= 148) return 'cap' + n
  if (n === 10) return 'cap9'
  if (n === 114) return 'cap114 (113a)'
  if (n === 115) return 'cap115 (113b)'
  if (n === 116) return 'cap116 (114-115)'
  if (n === 147) return 'cap147 (146-147)'
  return `cap${n} (${n - 1})`
}

// Analiza una cita sencilla. Devuelve { sigla, libro, capitulo, url } o null.
export function analizar(texto) {
  const m = (texto || '').match(RE_CITA)
  if (!m) return null
  let sigla = m[1].replace(/\s+/g, ' ')
  if (VARIANTES[sigla]) sigla = VARIANTES[sigla]
  sigla = sigla.replace(/\s/g, '')
  if (!LIBROS[sigla]) return null
  const cap = Number(m[2])
  const [libro, pagina] = LIBROS[sigla]
  let ancla = ''
  if (sigla === 'Sal') ancla = anclaSalmo(cap)
  else if (sigla !== '2Jn' && sigla !== '3Jn') ancla = 'cap' + cap
  const url = ENLACES.bibliaCEE + pagina + '/' + (ancla ? '#' + encodeURIComponent(ancla) : '')
  return { sigla, libro, capitulo: cap, url }
}

// Separa alternativas («Is 42,1-4 o Is 55,1-11») y quita la indicación del responsorio «(R. …)»
export function partes(texto) {
  return (texto || '').split(/\s+o\s+(?=\d?\s?[A-ZÉ])/).map(s => s.trim()).filter(Boolean)
}
export const sinResponsorio = t => (t || '').replace(/\s*\(R\.[^)]*\)\s*$/, '').trim()
