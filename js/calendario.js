// Calendario litúrgico de la Iglesia en Colombia, calculado en el dispositivo.
// Normas universales sobre el año litúrgico y el calendario (tabla de precedencia, n. 59-61),
// Calendario Romano General y Calendario Litúrgico Propio de Colombia (CEC, 2023):
// en Colombia la Epifanía se celebra el domingo entre el 2 y el 8 de enero, la Ascensión el VII domingo
// de Pascua y el Corpus Christi el domingo después de la Santísima Trinidad.
// Este cálculo se muestra siempre con el sello «calculado: verificar con el Ordo».

import { SANTORAL } from './santoral.js'

const DIA = 86400000
export const fecha = (y, m, d) => Date.UTC(y, m - 1, d)
export const iso = t => new Date(t).toISOString().slice(0, 10)
export const desdeISO = s => { const [y, m, d] = s.split('-').map(Number); return fecha(y, m, d) }
const dsem = t => new Date(t).getUTCDay() // 0 = domingo
const mas = (t, n) => t + n * DIA
const anio = t => new Date(t).getUTCFullYear()
const mmdd = t => iso(t).slice(5)
const domingoDe = t => mas(t, -dsem(t)) // domingo de la semana (o el mismo día si es domingo)
const domingoDesde = t => mas(t, (7 - dsem(t)) % 7) // primer domingo en o después de t
const dias = (a, b) => Math.round((b - a) / DIA)

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI', 'XXXII', 'XXXIII', 'XXXIV']
const ord = n => n + '.ª'

export const COLORES = {
  B: { clave: 'blanco', nombre: 'Blanco' },
  R: { clave: 'rojo', nombre: 'Rojo' },
  M: { clave: 'morado', nombre: 'Morado' },
  V: { clave: 'verde', nombre: 'Verde' },
  P: { clave: 'rosado', nombre: 'Rosado' },
}

export const GRADOS = {
  S: 'Solemnidad', F: 'Fiesta', FS: 'Fiesta', M: 'Memoria obligatoria', m: 'Memoria libre',
  D: 'Conmemoración', DOM: 'Domingo', FP: 'Feria privilegiada', FE: 'Feria', OCT: 'Octava', TRI: 'Triduo pascual',
}

// Precedencia (número menor = mayor precedencia), Normas universales n. 59
const PREC = { TRIDUO: 1, P2: 2, S: 3, D: 3, SPROPIA: 4, FS: 5, DOMINGO: 6, F: 7, FPROPIA: 8, P9: 9, M: 10, MPROPIA: 11, m: 12, FERIA: 13 }

// Celebraciones de fecha fija propias de Colombia (CEC, 2023) o con grado distinto del general
const PROPIO_CO = {
  '05-03': 'F', '05-04': 'F', '05-19': 'm', '07-09': 'F', '07-10': 'm', '08-23': 'F', '09-09': 'M', '10-21': 'M', '12-12': 'F',
  '08-19:1': 'm', '10-09:0': 'm',
}
const esPropio = (md, i) => PROPIO_CO[md] !== undefined && (i === 0 || PROPIO_CO[md + ':' + i] !== undefined) || PROPIO_CO[md + ':' + i] !== undefined

export function pascua(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1
  return fecha(y, mes, dia)
}
export const adviento = y => domingoDesde(fecha(y, 11, 27))

// Fechas clave del año litúrgico que empieza el I Domingo de Adviento del año civil y
export function anioLiturgico(y) {
  const adv = adviento(y), nav = fecha(y, 12, 25)
  const sf = dsem(nav) === 0 ? fecha(y, 12, 30) : domingoDesde(fecha(y, 12, 26))
  const epi = domingoDesde(fecha(y + 1, 1, 2))
  const dEpi = new Date(epi).getUTCDate()
  const bau = dEpi >= 7 ? mas(epi, 1) : mas(epi, 7)
  const pas = pascua(y + 1)
  const ceniza = mas(pas, -46), ramos = mas(pas, -7), jueves = mas(pas, -3), viernes = mas(pas, -2), sabado = mas(pas, -1)
  const pent = mas(pas, 49)
  const advSig = adviento(y + 1)
  const fin = anio(adv) + 1 // año civil en que termina el año litúrgico
  return {
    y, fin, adv, nav, sf, epi, bau, ceniza, ramos, jueves, viernes, sabado, pas, pent, advSig,
    ascension: mas(pas, 42), madreIglesia: mas(pent, 1), sumoSacerdote: mas(pent, 4), trinidad: mas(pent, 7),
    corpus: mas(pent, 14), sagradoCorazon: mas(pent, 19), inmaculadoCorazon: mas(pent, 20), cristoRey: mas(advSig, -7),
    cicloDominical: ['C', 'A', 'B'][fin % 3], cicloFerial: fin % 2 === 1 ? 'I' : 'II',
  }
}

export function anioDe(t) {
  const y = anio(t)
  return t >= adviento(y) ? anioLiturgico(y) : anioLiturgico(y - 1)
}

// Traslado de solemnidades impedidas (Normas universales n. 60)
function solemnidadesTrasladadas(A) {
  const mapa = {}
  const trasladar = (md, yCivil, nuevo) => { mapa[iso(nuevo)] = { md, original: iso(fecha(yCivil, +md.slice(0, 2), +md.slice(3))) } }
  // Inmaculada en domingo de Adviento → lunes
  const inm = fecha(A.y, 12, 8)
  if (dsem(inm) === 0) trasladar('12-08', A.y, mas(inm, 1))
  // San José: en domingo de Cuaresma → lunes; en Semana Santa → sábado anterior al Domingo de Ramos
  const jose = fecha(A.fin, 3, 19)
  if (jose >= A.ramos && jose <= A.pas) trasladar('03-19', A.fin, mas(A.ramos, -1))
  else if (dsem(jose) === 0 && jose >= A.ceniza) trasladar('03-19', A.fin, mas(jose, 1))
  // Anunciación: en Semana Santa u Octava de Pascua → lunes después del II Domingo de Pascua; en domingo de Cuaresma → lunes
  const anun = fecha(A.fin, 3, 25)
  if (anun >= A.ramos && anun <= mas(A.pas, 7)) trasladar('03-25', A.fin, mas(A.pas, 8))
  else if (dsem(anun) === 0 && anun >= A.ceniza) trasladar('03-25', A.fin, mas(anun, 1))
  return mapa
}

function tiempoDe(t, A) {
  if (t < A.nav) return { tiempo: 'ADV', semana: Math.floor(dias(A.adv, t) / 7) + 1 }
  if (t <= A.bau) return { tiempo: 'NAV', semana: 0 }
  if (t < A.ceniza) return { tiempo: 'TO', semana: Math.floor(dias(domingoDe(A.bau), domingoDe(t)) / 7) + 1 }
  if (t < A.ramos) {
    const d1 = mas(A.ceniza, 4)
    return { tiempo: 'CUA', semana: t < d1 ? 0 : Math.floor(dias(d1, t) / 7) + 1 }
  }
  if (t < A.jueves) return { tiempo: 'SS', semana: 6 }
  if (t < A.pas) return { tiempo: 'TRI', semana: 0 }
  if (t <= A.pent) return { tiempo: 'PAS', semana: Math.floor(dias(A.pas, t) / 7) + 1 }
  return { tiempo: 'TO', semana: 34 - Math.floor(dias(domingoDe(t), A.cristoRey) / 7) }
}

const NOMBRE_TIEMPO = { ADV: 'Tiempo de Adviento', NAV: 'Tiempo de Navidad', TO: 'Tiempo Ordinario', CUA: 'Tiempo de Cuaresma', SS: 'Semana Santa', TRI: 'Triduo pascual', PAS: 'Tiempo de Pascua' }

function salterio(t, A, tp) {
  if (tp.tiempo === 'ADV' || tp.tiempo === 'TO' || tp.tiempo === 'PAS') return ((tp.semana - 1) % 4) + 1
  if (tp.tiempo === 'CUA') return tp.semana === 0 ? 4 : ((tp.semana - 1) % 4) + 1
  if (tp.tiempo === 'SS') return 2
  if (tp.tiempo === 'TRI') return t === A.jueves ? 2 : null
  if (tp.tiempo === 'NAV') {
    // Según el Ordo colombiano: del 2 de enero al sábado antes del Bautismo, ferias con la semana II;
    // la octava, las solemnidades y las fiestas tienen salmos propios
    if (t >= fecha(A.fin, 1, 2) && t < A.bau && t !== A.epi && dsem(t) !== 0) return 2
    return null
  }
  return null
}

function nombreTemporal(t, A, tp) {
  const dw = dsem(t), dn = DIAS[dw]
  switch (tp.tiempo) {
    case 'ADV':
      if (dw === 0) return `${ROMANOS[tp.semana]} Domingo de Adviento` + (tp.semana === 3 ? ' («Gaudete»)' : '')
      if (t >= fecha(A.y, 12, 17)) return `Feria privilegiada de Adviento (${new Date(t).getUTCDate()} de diciembre)`
      return `${dn} de la ${ord(tp.semana)} semana de Adviento`
    case 'NAV': {
      if (iso(t) === iso(A.nav)) return 'Natividad del Señor'
      if (t === A.sf) return 'La Sagrada Familia de Jesús, María y José'
      if (iso(t) === iso(fecha(A.fin, 1, 1))) return 'Santa María, Madre de Dios'
      if (t === A.epi) return 'La Epifanía del Señor'
      if (t === A.bau) return 'El Bautismo del Señor'
      if (t < fecha(A.fin, 1, 1)) return `${dn} de la Octava de Navidad`
      if (dw === 0) return 'II Domingo después de Navidad'
      if (t < A.epi) return `${dn} del Tiempo de Navidad (antes de la Epifanía)`
      return `${dn} después de la Epifanía`
    }
    case 'TO':
      if (dw === 0) return `${ROMANOS[tp.semana]} Domingo del Tiempo Ordinario`
      return `${dn} de la ${ord(tp.semana)} semana del Tiempo Ordinario`
    case 'CUA':
      if (t === A.ceniza) return 'Miércoles de Ceniza'
      if (tp.semana === 0) return `${dn} después de Ceniza`
      if (dw === 0) return `${ROMANOS[tp.semana]} Domingo de Cuaresma` + (tp.semana === 4 ? ' («Laetare»)' : '')
      return `${dn} de la ${ord(tp.semana)} semana de Cuaresma`
    case 'SS':
      if (t === A.ramos) return 'Domingo de Ramos en la Pasión del Señor'
      return `${dn} Santo`
    case 'TRI':
      if (t === A.jueves) return 'Jueves Santo (por la tarde: Misa de la Cena del Señor)'
      if (t === A.viernes) return 'Viernes Santo de la Pasión del Señor'
      return 'Sábado Santo'
    case 'PAS':
      if (t === A.pas) return 'Domingo de Pascua de la Resurrección del Señor'
      if (t < mas(A.pas, 7)) return `${dn} de la Octava de Pascua`
      if (t === mas(A.pas, 7)) return 'II Domingo de Pascua o de la Divina Misericordia'
      if (t === A.ascension) return 'La Ascensión del Señor'
      if (t === A.pent) return 'Domingo de Pentecostés'
      if (dw === 0) return `${ROMANOS[tp.semana]} Domingo de Pascua`
      return `${dn} de la ${ord(tp.semana)} semana de Pascua`
  }
  return dn
}

// Precedencia y grado del día temporal
function temporal(t, A, tp) {
  const dw = dsem(t)
  let prec = PREC.FERIA, grado = 'FE', color = 'V'
  switch (tp.tiempo) {
    case 'ADV': color = 'M'; if (dw === 0) { prec = PREC.P2; grado = 'DOM' } else if (t >= fecha(A.y, 12, 17)) { prec = PREC.P9; grado = 'FP' }; break
    case 'NAV':
      color = 'B'
      if (iso(t) === iso(A.nav) || t === A.epi) { prec = PREC.P2; grado = 'S' }
      else if (iso(t) === iso(fecha(A.fin, 1, 1))) { prec = PREC.S; grado = 'S' }
      else if (t === A.sf || t === A.bau) { prec = PREC.FS; grado = 'F' }
      else if (t < fecha(A.fin, 1, 1)) { prec = PREC.P9; grado = 'FE' }
      else if (dw === 0) { prec = PREC.DOMINGO; grado = 'DOM' }
      break
    case 'TO': color = 'V'; if (dw === 0) { prec = PREC.DOMINGO; grado = 'DOM' }; break
    case 'CUA': color = 'M'; prec = dw === 0 || t === A.ceniza ? PREC.P2 : PREC.P9; grado = dw === 0 ? 'DOM' : 'FE'; break
    case 'SS': color = t === A.ramos ? 'R' : 'M'; prec = PREC.P2; grado = t === A.ramos ? 'DOM' : 'FP'; break
    case 'TRI': color = t === A.jueves ? 'B' : t === A.viernes ? 'R' : 'M'; prec = PREC.TRIDUO; grado = 'TRI'; break
    case 'PAS':
      color = t === A.pent ? 'R' : 'B'
      if (t <= mas(A.pas, 7)) { prec = t === A.pas ? PREC.TRIDUO : PREC.P2; grado = t === A.pas ? 'S' : dw === 0 ? 'DOM' : 'OCT' }
      else if (dw === 0 || t === A.ascension) { prec = PREC.P2; grado = t === A.ascension || t === A.pent ? 'S' : 'DOM' }
      break
  }
  return { prec, grado, color }
}

// Celebraciones móviles (además de las de Navidad y Pascua tratadas como temporales)
function moviles(t, A) {
  const r = []
  if (t === A.madreIglesia) r.push(['M', 'B', 'Bienaventurada Virgen María, Madre de la Iglesia', 'calc'])
  if (t === A.sumoSacerdote) r.push(['FP', 'B', 'Nuestro Señor Jesucristo, Sumo y Eterno Sacerdote', 'co'])
  if (t === A.trinidad) r.push(['S', 'B', 'La Santísima Trinidad', 'calc'])
  if (t === A.corpus) r.push(['S', 'B', 'El Cuerpo y la Sangre Santísimos de Cristo', 'co'])
  if (t === A.sagradoCorazon) r.push(['S', 'B', 'Sagrado Corazón de Jesús', 'calc'])
  if (t === A.inmaculadoCorazon) r.push(['M', 'B', 'Inmaculado Corazón de la Bienaventurada Virgen María', 'calc'])
  if (t === A.cristoRey) r.push(['S', 'B', 'Nuestro Señor Jesucristo, Rey del Universo', 'calc'])
  return r
}

const precDe = (g, propio) => g === 'S' ? (propio ? PREC.SPROPIA : PREC.S) : g === 'D' ? PREC.D : g === 'FS' ? PREC.FS : g === 'F' ? (propio ? PREC.FPROPIA : PREC.F)
  : g === 'FP' ? PREC.FPROPIA : g === 'M' ? (propio ? PREC.MPROPIA : PREC.M) : PREC.m

// Devuelve la descripción litúrgica completa de una fecha (cadena AAAA-MM-DD o marca de tiempo UTC)
export function dia(f) {
  const t = typeof f === 'string' ? desdeISO(f) : f
  const A = anioDe(t)
  const tp = tiempoDe(t, A)
  const dw = dsem(t)
  const base = temporal(t, A, tp)
  const nombreT = nombreTemporal(t, A, tp)
  const md = mmdd(t)
  const tras = solemnidadesTrasladadas(A)

  // Candidatos del santoral
  let cands = []
  const fijos = SANTORAL[md] || []
  fijos.forEach((c, i) => {
    const propio = esPropio(md, i)
    cands.push({ grado: c[0], color: c[1], nombre: c[2], prec: precDe(c[0], propio), propio, fuente: propio ? 'co' : 'crg' })
  })
  // Las solemnidades trasladadas a otro día no se celebran en su fecha
  const trasladadasDesdeHoy = Object.values(tras).some(x => x.original === iso(t))
  if (trasladadasDesdeHoy) cands = cands.filter(c => c.grado !== 'S')
  if (tras[iso(t)]) {
    const s = (SANTORAL[tras[iso(t)].md] || [])[0]
    if (s) cands.push({ grado: s[0], color: s[1], nombre: s[2] + ' (trasladada)', prec: PREC.S, propio: false, fuente: 'crg', trasladada: tras[iso(t)].original })
  }
  for (const c of moviles(t, A)) cands.push({ grado: c[0] === 'FP' ? 'F' : c[0], color: c[1], nombre: c[2], prec: c[0] === 'FP' ? PREC.FPROPIA : precDe(c[0], false), propio: c[3] === 'co', fuente: c[3] === 'co' ? 'co' : 'calc' })
  // Las fiestas de Navidad del santoral (26-28 dic) son parte de la octava: se mantienen como fiestas
  // Una memoria obligatoria móvil (Inmaculado Corazón, Madre de la Iglesia) prevalece sobre la de fecha fija,
  // como en el Ordo colombiano; dos memorias obligatorias fijas el mismo día pasan a libres
  const oblig = cands.filter(c => c.grado === 'M')
  if (oblig.length > 1) {
    const movil = oblig.find(c => c.fuente === 'calc')
    if (movil) cands = cands.filter(c => !(c.grado === 'M' && c !== movil))
    else oblig.forEach(c => { c.grado = 'm'; c.prec = PREC.m })
  }

  cands.sort((a, b) => a.prec - b.prec)
  const top = cands[0]

  const res = {
    fecha: iso(t), diaSemana: DIAS[dw], esDomingo: dw === 0,
    tiempo: tp.tiempo, tiempoNombre: NOMBRE_TIEMPO[tp.tiempo], semana: tp.semana,
    salterio: salterio(t, A, tp), cicloDominical: A.cicloDominical, cicloFerial: A.cicloFerial,
    temporal: nombreT, celebracion: null, grado: GRADOS[base.grado], color: [base.color], opciones: [], conmemoraciones: [],
    fuente: 'calc',
  }

  const tiempoPrivilegiado = tp.tiempo === 'CUA' || tp.tiempo === 'SS' || (tp.tiempo === 'ADV' && t >= fecha(A.y, 12, 17)) || (tp.tiempo === 'NAV' && t < fecha(A.fin, 1, 1))
  const octavaPascua = tp.tiempo === 'PAS' && t <= mas(A.pas, 7)

  if (top && top.prec < base.prec) {
    // La celebración del santoral o móvil prevalece
    if (top.grado === 'm') {
      res.opciones = cands.filter(c => c.grado === 'm').map(c => ({ nombre: c.nombre, color: COLORES[c.color].nombre, fuente: c.fuente }))
    } else {
      res.celebracion = top.nombre
      res.grado = GRADOS[top.grado]
      res.color = [top.color]
      res.fuente = top.fuente === 'co' ? 'co' : top.fuente
      if (top.trasladada) res.trasladadaDesde = top.trasladada
      // memorias libres además de una obligatoria no se celebran; se dejan como nota solo si son memorias
    }
  } else if (top) {
    // El día temporal prevalece: las memorias pasan a conmemoración en tiempos privilegiados u omitidas
    const memorias = cands.filter(c => c.grado === 'M' || c.grado === 'm')
    // Del 17 al 24 de diciembre, en la octava de Navidad y en las ferias de Cuaresma las memorias pasan a
    // conmemoración; el Miércoles de Ceniza y la Semana Santa no admiten ninguna (IGMR 355a)
    const sinConmemoracion = t === A.ceniza || tp.tiempo === 'SS'
    if (tiempoPrivilegiado && !res.esDomingo && !sinConmemoracion) res.conmemoraciones = memorias.map(c => c.nombre)
    // en domingos, octava de Pascua y días mayores se omiten
  }
  // Ferias del Tiempo Ordinario con memoria libre: «Feria o memoria libre»
  if (!res.celebracion && res.opciones.length) {
    res.grado = 'Feria o memoria libre'
    res.color = [base.color, ...new Set(res.opciones.map(o => o.color === 'Rojo' ? 'R' : 'B'))]
  }
  // Santa María en sábado (memoria libre) en sábados del Tiempo Ordinario sin memoria obligatoria
  if (tp.tiempo === 'TO' && dw === 6 && !res.celebracion) {
    res.opciones.push({ nombre: 'Santa María en sábado', color: 'Blanco', fuente: 'crg' })
    res.grado = res.grado === GRADOS.FE ? 'Feria o Santa María en sábado' : 'Feria, memoria libre o Santa María en sábado'
    if (!res.color.includes('B')) res.color.push('B')
  }
  // Rosado opcional en Gaudete y Laetare
  if (tp.tiempo === 'ADV' && dw === 0 && tp.semana === 3) res.color = ['M', 'P']
  if (tp.tiempo === 'CUA' && dw === 0 && tp.semana === 4) res.color = ['M', 'P']
  // Conmemoración de los fieles difuntos: grado propio
  if (md === '11-02' && res.celebracion) res.grado = 'Conmemoración'
  res.color = [...new Set(res.color)]
  res.colorNombre = res.color.map(c => COLORES[c].nombre).join(' o ')
  res.titulo = res.celebracion || nombreT
  res.octavaPascua = octavaPascua
  res.clave = claveLecturas(t, A, tp, res)
  return res
}

// Clave para buscar las citas de las lecturas en un Ordo de otro año (por día litúrgico, no por fecha civil)
function claveLecturas(t, A, tp, res) {
  const dw = dsem(t), md = mmdd(t)
  if (res.celebracion && /^(Solemnidad|Fiesta|Conmemoración)$/.test(res.grado)) {
    if (res.fuente === 'calc' || res.fuente === 'co') {
      // móviles: por nombre
      // Lecturas que cambian según el ciclo dominical. Sumo y Eterno Sacerdote: sin fuente segura, se trata como variable.
      return { tipo: 'celebracion', id: res.celebracion.replace(/ \(trasladada\)$/, ''), dependeCiclo: /Domingo|Trinidad|Cuerpo|Rey|Sagrada Familia|Bautismo|Corazón de Jesús|Sumo y Eterno Sacerdote/.test(res.celebracion) }
    }
    // La Transfiguración tiene un Evangelio distinto en cada ciclo (Mt, Mc, Lc)
    const id = (res.trasladadaDesde || iso(t)).slice(5)
    return { tipo: 'santoral', id, dependeCiclo: id === '08-06' }
  }
  switch (tp.tiempo) {
    // Lunes de la I semana de Adviento: en el año A se lee Is 4,2-6 en lugar de Is 2,1-5
    case 'ADV': return t >= fecha(A.y, 12, 17) && dw !== 0 ? { tipo: 'fecha', id: md } : { tipo: 'temporal', id: `ADV-${tp.semana}-${dw}`, dependeCiclo: dw === 0 || (tp.semana === 1 && dw === 1) }
    case 'NAV':
      if (t === A.sf) return { tipo: 'temporal', id: 'NAV-SF', dependeCiclo: true }
      if (t === A.epi) return { tipo: 'temporal', id: 'NAV-EPI' }
      if (t === A.bau) return { tipo: 'temporal', id: 'NAV-BAU', dependeCiclo: true }
      if (dw === 0) return { tipo: 'temporal', id: 'NAV-D2' }
      if (t > A.epi) return { tipo: 'temporal', id: `NAV-POSTEPI-${dw}` }
      return { tipo: 'fecha', id: md }
    case 'TO': return { tipo: 'temporal', id: `TO-${tp.semana}-${dw}`, dependeCiclo: true }
    // Lunes de la V semana de Cuaresma: en el año C cambia el Evangelio (Jn 8,12-20)
    case 'CUA': return { tipo: 'temporal', id: tp.semana === 0 ? `CUA-0-${dw}` : `CUA-${tp.semana}-${dw}`, dependeCiclo: dw === 0 || (tp.semana === 5 && dw === 1) }
    case 'SS': return { tipo: 'temporal', id: `SS-${dw}`, dependeCiclo: dw === 0 }
    // Vigilia pascual: el Evangelio cambia según el ciclo
    case 'TRI': return { tipo: 'temporal', id: `TRI-${dw}`, dependeCiclo: dw === 6 }
    // Lunes de la IV semana de Pascua: en el año A se lee Jn 10,11-18; en B y C, Jn 10,1-10
    case 'PAS': return { tipo: 'temporal', id: `PAS-${tp.semana}-${dw}`, dependeCiclo: dw === 0 || (tp.semana === 4 && dw === 1) }
  }
  return { tipo: 'fecha', id: md }
}

// Días siguientes, para la vista de próximos días
export function proximos(desde, n) {
  const t0 = typeof desde === 'string' ? desdeISO(desde) : desde
  return Array.from({ length: n }, (_, i) => dia(mas(t0, i)))
}

// Fecha de hoy en Bogotá (independiente de la zona horaria del teléfono)
export function hoyEn(zona = 'America/Bogota', ahora = new Date()) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora)
  return p // AAAA-MM-DD
}
export function horaEn(zona = 'America/Bogota', ahora = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: zona, hour: '2-digit', minute: '2-digit', hour12: false }).format(ahora)
  const [h, m] = p.split(':').map(Number)
  return h * 60 + m
}
