// Orar y Amar · app de oración católica para uso personal. Todo se guarda en el teléfono.
import { APP, ENLACES, NOVEDADES } from './config.js'
import { dia, hoyEn, horaEn, desdeISO, iso } from './calendario.js'
import { analizar, partes, sinResponsorio } from './biblia.js'
import * as db from './almacen.js'
import { leerOrdo, prepararOrdo, compararConCalculo } from './ordo.js'
import { empaquetar, leerCabecera, desempaquetar } from './cripto.js'
import { horaQueToca, HORARIO_PREDETERMINADO, NOMBRES_HORAS, ORDEN_HORAS } from './horas.js'
import { SELLOS, FUENTES } from './fuentes.js'

const DIA_MS = 86400000
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const mayus = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s
const masDias = (f, n) => iso(desdeISO(f) + n * DIA_MS)
const hoy = () => hoyEn(APP.zona)
const fmtLarga = f => mayus(new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(desdeISO(f)))
const fmtCorta = f => new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(desdeISO(f))
const fmtMes = ym => mayus(new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(desdeISO(ym + '-01')))
const ROMANO = n => ['', 'I', 'II', 'III', 'IV'][n] || String(n)
const CLASE_COLOR = { Blanco: 'B', Rojo: 'R', Morado: 'M', Verde: 'V', Rosado: 'P' }
// Días de precepto en Colombia además de todos los domingos: 1 de enero, 8 y 25 de diciembre
// (CEC, Instrucción pastoral de 1983, n. 3.1, aprobada por la Santa Sede; CIC c. 1246 §2).
const PRECEPTO = new Set(['01-01', '12-08', '12-25'])
const esPrecepto = f => new Date(desdeISO(f)).getUTCDay() === 0 || PRECEPTO.has(f.slice(5))

// ---------- Estado ----------
const estado = {
  ajustes: { tema: 'sistema', letra: 100, horario: { ...HORARIO_PREDETERMINADO } },
  ordos: {},          // anio -> { meta, porFecha, porClave, diferencias }
  datos: {},          // archivos de data/
  instalar: null,     // evento beforeinstallprompt
  renderId: 0,
}
const ARCHIVOS = { lecturas: 'lecturas-2027.json', dh: 'dh-ccc.json', ccc: 'ccc-paginas.json', intenciones: 'intenciones.json' }
async function dato(nombre) {
  if (!estado.datos[nombre]) {
    const r = await fetch(`./data/${ARCHIVOS[nombre]}`)
    if (!r.ok) throw new Error('No se pudo leer ' + nombre)
    estado.datos[nombre] = await r.json()
  }
  return estado.datos[nombre]
}

async function cargarEstado() {
  const a = await db.leer('ajustes', 'principal')
  if (a && typeof a === 'object') {
    const horario = { ...HORARIO_PREDETERMINADO }
    for (const k of ORDEN_HORAS) if (a.horario && /^\d{2}:\d{2}$/.test(a.horario[k])) horario[k] = a.horario[k]
    const letra = Number(a.letra)
    estado.ajustes = {
      tema: ['sistema', 'claro', 'oscuro'].includes(a.tema) ? a.tema : 'sistema',
      letra: letra >= 85 && letra <= 150 ? Math.round(letra / 5) * 5 : 100,
      horario,
    }
  }
  estado.ordos = {}
  const ordos = await db.todo('ordo')
  for (const [k, v] of Object.entries(ordos)) if (/^anio:\d{4}$/.test(k) && ordoValido(v)) estado.ordos[k.slice(5)] = v
  aplicarApariencia()
}
// Comprueba la forma de un Ordo guardado (puede venir de una copia restaurada)
function ordoValido(o) {
  return o && o.meta && Number.isInteger(o.meta.anioLiturgico) && Number.isInteger(o.meta.dias) && /^\d{4}-\d{2}-\d{2}$/.test(o.meta.desde) && /^\d{4}-\d{2}-\d{2}$/.test(o.meta.hasta)
    && o.porFecha && typeof o.porFecha === 'object' && Object.keys(o.porFecha).every(f => /^\d{4}-\d{2}-\d{2}$/.test(f) && Array.isArray(o.porFecha[f]))
    && Array.isArray(o.diferencias) && o.diferencias.every(d => /^\d{4}-\d{2}-\d{2}$/.test(d.fecha))
}
async function guardarAjustes() { await db.guardar('ajustes', 'principal', estado.ajustes); aplicarApariencia() }
function aplicarApariencia() {
  const r = document.documentElement
  if (estado.ajustes.tema === 'claro') r.dataset.theme = 'light'
  else if (estado.ajustes.tema === 'oscuro') r.dataset.theme = 'dark'
  else delete r.dataset.theme
  r.style.setProperty('--escala', (estado.ajustes.letra || 100) / 100)
}

// ---------- Piezas de interfaz ----------
function sello(k, extra) {
  const s = SELLOS[k]
  return `<button type="button" class="sello sello-${s.tono}" data-accion="ayuda" data-texto="${esc(s.ayuda)}" aria-label="Procedencia: ${esc(s.texto)}. Toca para saber más">${esc(s.texto)}${extra ? ` · ${esc(extra)}` : ''}</button>`
}
function enlaceExterno(texto, url, clase = 'enlace') {
  return `<a class="${clase}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(texto)}<span class="ext" aria-hidden="true">↗</span><span class="sr"> (se abre fuera de la app)</span></a>`
}
function chipCita(texto, volver) {
  return partes(texto).map(p => {
    const a = analizar(sinResponsorio(p))
    if (!a) return `<span class="cita cita-texto">${esc(p)}</span>`
    return `<a class="cita" href="#/leer?c=${encodeURIComponent(p)}&v=${encodeURIComponent(volver)}" aria-label="Leer ${esc(p)} (${esc(a.libro)})">${esc(p)}</a>`
  }).join('<span class="o"> o </span>')
}
function mostrarAyuda(texto, titulo = 'Procedencia') {
  const d = $('#dialogo')
  $('#dialogo-titulo').textContent = titulo
  $('#dialogo-texto').textContent = texto
  d.showModal()
}
function aviso(texto, accion) {
  const t = $('#aviso')
  t.innerHTML = `<span>${esc(texto)}</span>${accion ? `<button type="button" class="boton-texto" id="aviso-accion">${esc(accion.texto)}</button>` : ''}`
  t.hidden = false
  if (accion) $('#aviso-accion').onclick = () => { t.hidden = true; accion.fn() }
  clearTimeout(aviso.t)
  // Un aviso normal se cierra solo; si hay una versión nueva esperando, se vuelve a ofrecer
  if (!accion) aviso.t = setTimeout(() => { t.hidden = true; if (estado.nuevaVersion) ofrecerActualizacion() }, 4000)
}

// ---------- Lecturas del día (con su procedencia) ----------
function ordoDeFecha(f) {
  for (const o of Object.values(estado.ordos)) if (o.porFecha && o.porFecha[f]) return { entradas: o.porFecha[f], meta: o.meta }
  return null
}
function rolesOrdo(lista) {
  const esEv = s => /^(Mt|Mc|Lc|Jn)\s/.test(s)
  return lista.map((s, i) => {
    let r
    if (!analizar(sinResponsorio(s))) r = 'Nota'
    else if (i === 0) r = '1.ª lectura'
    else if (i === lista.length - 1 && esEv(s)) r = 'Evangelio'
    else if (/^Sal\s/.test(s) || i === 1) r = 'Salmo'
    else r = '2.ª lectura'
    return [r, s]
  })
}
async function lecturasDelDia(f, c) {
  // 1. Ordo importado de ese año
  const o = ordoDeFecha(f)
  if (o) {
    const grupos = o.entradas.filter(e => e.lecturas.length).map(e => ({ n: o.entradas.length > 1 ? (e.celebracion || e.cabecera) : null, l: rolesOrdo(e.lecturas) }))
    if (grupos.length) return { grupos, sello: 'ordo', extra: String(o.meta.anioLiturgico) }
  }
  // 2. Ordo de otro año, mismo día litúrgico, si sus lecturas no dependen del ciclo
  if (!c.clave.dependeCiclo) {
    const k = c.clave.tipo + ':' + c.clave.id
    for (const ord of Object.values(estado.ordos)) {
      const x = ord.porClave && ord.porClave[k]
      if (x) return { grupos: [{ n: null, l: rolesOrdo(x.lecturas) }], sello: 'ordoOtroAnio', extra: `Ordo ${ord.meta.anioLiturgico}`, origen: x.fecha }
    }
  }
  // 3. Tabla de referencia del Leccionario incluida en la app
  try {
    const t = await dato('lecturas')
    const d = t[f]
    if (d) return { grupos: d.m, sello: 'leccionario', nota: d.nota }
  } catch { }
  return null
}
const evangelioDe = lect => {
  if (!lect) return null
  for (const g of lect.grupos) if (!g.alt) for (const [r, cita] of g.l) if (r === 'Evangelio') return partes(cita)[0]
  return null
}

// ---------- Catecismo del domingo ----------
async function catecismoDelDia(c) {
  const dh = await dato('dh')
  const ciclo = dh[c.cicloDominical] || {}
  return ciclo[c.clave.id] || dh.S[c.clave.id] || null
}
async function enlacesCatecismo(grupo) {
  const rangos = await dato('ccc')
  const pagina = n => { let p = null; for (const [a, , pg] of rangos) { if (a <= n) p = pg; else break } return p }
  return grupo.split(/,\s*/).map(t => {
    const n = Number(t.split('-')[0])
    const pg = pagina(n)
    return pg ? `<a class="ccc" href="${ENLACES.catecismoPagina}${pg}" target="_blank" rel="noopener noreferrer" aria-label="Catecismo número ${esc(t)} (se abre en vatican.va)">${esc(t)}</a>` : esc(t)
  }).join(', ')
}

// ---------- Vista: día (Hoy) ----------
async function vistaDia(f, esHoy) {
  const c = dia(f)
  const o = ordoDeFecha(f)
  const principal = o ? (o.entradas.find(e => !e.vigilia) || o.entradas[0]) : null
  const [lect, cec, intenciones] = await Promise.all([lecturasDelDia(f, c), catecismoDelDia(c).catch(() => null), dato('intenciones').catch(() => ({}))])
  const colorNombre = principal && principal.color ? principal.color : c.colorNombre
  const colorClase = CLASE_COLOR[(colorNombre.match(/Blanco|Rojo|Morado|Verde|Rosado/) || ['Verde'])[0]]
  const grado = principal && principal.grado ? principal.grado : c.grado
  const fiesta = /Solemnidad|Fiesta/.test(c.grado)
  const volver = esHoy ? '#/hoy' : `#/dia/${f}`
  const partesMeta = []
  if (c.salterio && !fiesta) partesMeta.push(`Semana ${ROMANO(c.salterio)} del salterio`)
  partesMeta.push(`Ciclo ${c.cicloDominical} · Año ${c.cicloFerial}`)

  let h = `<header class="banda lit-${colorClase}">
    <p class="banda-fecha">${esc(fmtLarga(f))}${esHoy ? ' · hoy' : ''}</p>
    <h1 class="banda-titulo">${esc(c.titulo)}</h1>
    ${principal && principal.celebracion && principal.celebracion !== c.titulo ? `<p class="banda-ordo">${esc(principal.celebracion)}</p>` : ''}
    <p class="banda-meta"><span class="punto lit-${colorClase}" aria-hidden="true"></span>${esc([grado, colorNombre].filter(Boolean).join(' · '))}</p>
    <p class="banda-meta">${esc(partesMeta.join(' · '))}</p>
    ${c.opciones.length ? `<p class="banda-meta">Memoria libre: ${esc(c.opciones.map(x => x.nombre).join('; '))}</p>` : ''}
    ${c.conmemoraciones.length ? `<p class="banda-meta">Conmemoración: ${esc(c.conmemoraciones.join('; '))}</p>` : ''}
    ${esPrecepto(f) ? '<p class="banda-meta"><strong>Día de precepto</strong></p>' : ''}
    ${!esPrecepto(f) && esPrecepto(masDias(f, 1)) ? '<p class="banda-meta">La Misa de esta tarde ya cumple el precepto de mañana (CIC c. 1248 §1).</p>' : ''}
    <div class="banda-sellos">${principal ? sello('ordo', String(o.meta.anioLiturgico)) : sello('calculado', 'verifica con el Ordo')}</div>
  </header>
  <nav class="navdia" aria-label="Cambiar de día">
    <a href="#/dia/${masDias(f, -1)}" class="boton-sec" aria-label="Día anterior">‹ ${esc(fmtCorta(masDias(f, -1)))}</a>
    ${esHoy ? '' : '<a href="#/hoy" class="boton-sec">Hoy</a>'}
    <a href="#/dia/${masDias(f, 1)}" class="boton-sec" aria-label="Día siguiente">${esc(fmtCorta(masDias(f, 1)))} ›</a>
  </nav>`

  if (esHoy) h += tarjetaAhora(principal)
  if (esHoy && estado.instalar) h += `<section class="tarjeta tarjeta-suave"><h2>Instala la app</h2><p>Así abre al instante y funciona sin conexión.</p><button type="button" class="boton" data-accion="instalar">Instalar</button></section>`

  // Palabra
  h += `<section class="tarjeta" aria-labelledby="t-palabra"><div class="tarjeta-cab"><h2 id="t-palabra">La Palabra ${esHoy ? 'de hoy' : 'del día'}</h2>${lect ? sello(lect.sello, lect.extra) : ''}</div>`
  if (lect && lect.grupos.length) {
    for (const g of lect.grupos) {
      h += `<div class="grupo${g.alt ? ' grupo-alt' : ''}">${g.n ? `<h3>${esc(g.n)}</h3>` : ''}<dl class="lecturas">`
      for (const [rot, cita] of g.l) h += `<dt>${esc(rot)}</dt><dd>${chipCita(cita, volver)}</dd>`
      h += `</dl>${g.nota ? `<p class="nota">${esc(g.nota)}</p>` : ''}</div>`
    }
    if (lect.origen) h += `<p class="nota">Citas del ${esc(fmtLarga(lect.origen))}, mismo día litúrgico.</p>`
    if (lect.nota) h += `<p class="nota">${esc(lect.nota)}</p>`
    const ev = evangelioDe(lect)
    if (ev) h += `<a class="boton" href="#/lectio/${f}">Lectio divina con el Evangelio</a>`
    h += `<p class="nota sin-conexion">Sin conexión, lee estas citas en tu Biblia impresa.</p>`
  } else {
    h += `<p>${esc(lect && lect.nota ? lect.nota : 'Todavía no hay citas para este día. Importa el Ordo del año o consúltalo en el Ordo web.')}</p>`
  }
  h += `<p class="enlaces">${enlaceExterno('Ordo web (CEC)', ENLACES.ordoWeb)}</p></section>`

  // Catecismo del domingo
  if (cec && cec.length) {
    const grupos = await Promise.all(cec.map(enlacesCatecismo))
    h += `<section class="tarjeta" aria-labelledby="t-cec"><div class="tarjeta-cab"><h2 id="t-cec">El Catecismo ${c.esDomingo ? 'de este domingo' : 'de esta celebración'}</h2>${sello('santaSede', 'Directorio Homilético')}</div>
      <p class="nota">Números que el Directorio Homilético relaciona con las lecturas de hoy. Cada número abre el Catecismo en vatican.va.</p>
      <ul class="lista-cec">${grupos.map(g => `<li>CEC ${g}</li>`).join('')}</ul></section>`
  }

  // Intención del Papa
  const int = intenciones[f.slice(0, 7)]
  if (int) {
    h += `<section class="tarjeta" aria-labelledby="t-int"><div class="tarjeta-cab"><h2 id="t-int">Intención del Papa para este mes</h2>${sello('redPapa')}</div>
      <p class="intencion-titulo">${esc(int.titulo)}</p><p class="intencion">${esc(int.texto)}</p>
      <p class="enlaces">${enlaceExterno('Documento oficial (PDF)', int.fuente)}</p></section>`
  }

  // Lo que dice el Ordo importado sobre la Misa y el Oficio
  if (o) {
    for (const e of o.entradas) {
      const filas = []
      if (e.rubricaMisa) filas.push(['Misa', e.rubricaMisa])
      if (e.oficio.length) filas.push(['Oficio', e.oficio.join(' ')])
      if (e.notas.length) filas.push(['Notas', e.notas.join(' · ')])
      if (!filas.length) continue
      h += `<section class="tarjeta"><div class="tarjeta-cab"><h2>${esc(o.entradas.length > 1 ? (e.celebracion || e.cabecera) : 'Según tu Ordo')}</h2>${sello('ordo', String(o.meta.anioLiturgico))}</div>
        <dl class="ordo">${filas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></section>`
    }
  }
  return h
}

function tarjetaAhora(principal) {
  const min = horaEn(APP.zona)
  const t = horaQueToca(min, estado.ajustes.horario)
  const reloj = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
  const oficio = principal && principal.oficio.length ? `<p class="nota">Según tu Ordo: ${esc(principal.oficio.join(' '))}</p>` : ''
  return `<section class="tarjeta tarjeta-ahora" aria-labelledby="t-ahora">
    <div class="tarjeta-cab"><h2 id="t-ahora">Ahora · ${reloj} en Bogotá</h2>${sello('tradicion')}</div>
    <p class="ahora-hora">${esc(t.nombre)}</p><p class="nota">${esc(t.descripcion)} · desde las ${esc(t.desde)}</p>
    ${oficio}
    <div class="botones"><a class="boton" href="${ENLACES.eprex}">Rezar en ePrex</a>
    ${t.noche ? '<a class="boton boton-sec" href="#/examen">Examen de la noche</a>' : ''}</div>
    <p class="nota">Si se abre Google Play, toca «Abrir». Después: ${esc(t.siguiente.nombre)}, a las ${esc(t.siguiente.desde)}. Puedes cambiar los horarios en Ajustes.</p>
  </section>`
}

// ---------- Vista: calendario del mes ----------
function vistaCalendario(ym) {
  ym = ym || hoy().slice(0, 7)
  const [y, m] = ym.split('-').map(Number)
  const primero = Date.UTC(y, m - 1, 1)
  const diasMes = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const inicio = new Date(primero).getUTCDay()
  const anterior = iso(Date.UTC(y, m - 2, 1)).slice(0, 7), siguiente = iso(Date.UTC(y, m, 1)).slice(0, 7)
  const hoyF = hoy()
  let celdas = ''
  for (let i = 0; i < inicio; i++) celdas += '<div class="celda vacia" aria-hidden="true"></div>'
  const lista = []
  for (let d = 1; d <= diasMes; d++) {
    const f = `${ym}-${String(d).padStart(2, '0')}`
    const c = dia(f)
    const o = ordoDeFecha(f)
    const p = o ? (o.entradas.find(e => !e.vigilia) || o.entradas[0]) : null
    const colorNombre = p && p.color ? p.color : c.colorNombre
    const cl = CLASE_COLOR[(colorNombre.match(/Blanco|Rojo|Morado|Verde|Rosado/) || ['Verde'])[0]]
    const marca = /Solemnidad/.test(c.grado) ? 'S' : /Fiesta/.test(c.grado) ? 'F' : /obligatoria/.test(c.grado) ? 'M' : ''
    celdas += `<a class="celda${f === hoyF ? ' es-hoy' : ''}${c.esDomingo ? ' domingo' : ''}" href="#/dia/${f}" aria-label="${esc(fmtLarga(f))}: ${esc(c.titulo)}, ${esc(colorNombre)}">
      <span class="num">${d}</span><span class="barra lit-${cl}"></span>${marca ? `<span class="marca">${marca}</span>` : ''}</a>`
    if (marca || c.esDomingo) lista.push({ f, c, cl })
  }
  return `<header class="cabecera"><h1>${esc(fmtMes(ym))}</h1>${sello('calculado', 'verifica con el Ordo')}</header>
  <nav class="navdia" aria-label="Cambiar de mes"><a class="boton-sec" href="#/calendario/${anterior}">‹ ${esc(fmtMes(anterior))}</a><a class="boton-sec" href="#/calendario/${siguiente}">${esc(fmtMes(siguiente))} ›</a></nav>
  <div class="mes" role="group" aria-label="Días del mes">
    ${['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(x => `<div class="dsem" aria-hidden="true">${x}</div>`).join('')}
    ${celdas}
  </div>
  <p class="nota leyenda">S: solemnidad · F: fiesta · M: memoria obligatoria. La barra muestra el color litúrgico.</p>
  <section class="tarjeta"><h2>Domingos y celebraciones</h2><ul class="lista-dias">
    ${lista.map(({ f, c, cl }) => `<li><a href="#/dia/${f}"><span class="punto lit-${cl}" aria-hidden="true"></span><span class="ld-fecha">${esc(fmtCorta(f))}</span><span class="ld-titulo">${esc(c.titulo)}</span><span class="ld-grado">${esc(c.grado)}</span></a></li>`).join('')}
  </ul></section>`
}

// ---------- Vista: orar ----------
async function vistaOrar() {
  const f = hoy()
  const hecho = await db.leer('registro', 'examen:' + f)
  return `<header class="cabecera"><h1>Orar</h1></header>
  <a class="tarjeta tarjeta-enlace" href="#/examen"><h2>Examen de la noche</h2><p>Cinco pasos breves para terminar el día con Dios, según San Ignacio de Loyola.${hecho ? ' <strong>Hoy ya lo hiciste.</strong>' : ''}</p></a>
  <a class="tarjeta tarjeta-enlace" href="#/lectio/${f}"><h2>Lectio divina</h2><p>Con el Evangelio de hoy, siguiendo los pasos de Verbum Domini.</p></a>
  <a class="tarjeta tarjeta-enlace" href="#/cuaderno"><h2>Mi cuaderno</h2><p>Lo que has escrito en la lectio y en el examen. Solo está en tu teléfono.</p></a>
  <a class="tarjeta tarjeta-enlace" href="${ENLACES.eprex}"><h2>Liturgia de las Horas</h2><p>Ábrela en ePrex.</p></a>`
}

// ---------- Vista: examen de la noche ----------
const PASOS_EXAMEN = [
  ['Dar gracias', 'Recuerda con calma lo que has recibido hoy y da gracias a Dios por cada don.'],
  ['Pedir luz', 'Pide al Espíritu Santo la gracia de ver tu día como Dios lo ve, para reconocer tus faltas y apartarte de ellas.'],
  ['Repasar el día', 'Recorre el día desde que te levantaste, hora por hora: primero tus pensamientos, después tus palabras y después tus obras.'],
  ['Pedir perdón', 'Pide perdón a Dios por tus faltas, confiando en su misericordia.'],
  ['Proponer con su gracia', 'Haz un propósito sencillo para mañana, con la ayuda de su gracia. Termina rezando el Padrenuestro.'],
]
async function vistaExamen() {
  const f = hoy()
  const nota = (await db.leer('notas', 'examen:' + f)) || {}
  return `<header class="cabecera"><h1>Examen de la noche</h1>${sello('tradicion', 'Ejercicios Espirituales, 43')}</header>
  <p class="nota">${esc(fmtLarga(f))}. Avanza a tu ritmo; puede durar de 3 a 7 minutos.</p>
  <ol class="pasos" id="pasos">
    ${PASOS_EXAMEN.map(([t, d], i) => `<li class="paso${i === 0 ? ' activo' : ''}" data-paso="${i}"><h2>${i + 1}. ${esc(t)}</h2><p>${esc(d)}</p>
      ${i === 4 ? `<label class="campo">Mi propósito (opcional)<textarea id="ex-proposito" rows="3" placeholder="Solo queda en tu teléfono">${esc(nota.proposito || '')}</textarea></label>` : ''}
      <div class="botones">${i > 0 ? '<button type="button" class="boton-sec" data-accion="paso-ant">Atrás</button>' : ''}
      ${i < 4 ? '<button type="button" class="boton" data-accion="paso-sig">Siguiente</button>' : '<button type="button" class="boton" data-accion="examen-fin">Terminar</button>'}</div></li>`).join('')}
  </ol>`
}

// ---------- Vista: lectio divina ----------
const PASOS_LECTIO = [
  ['lectio', 'Lectura (lectio)', '¿Qué dice el texto bíblico en sí mismo?', null],
  ['meditatio', 'Meditación (meditatio)', '¿Qué nos dice el texto bíblico a nosotros?', 'frase'],
  ['oratio', 'Oración (oratio)', '¿Qué decimos nosotros al Señor como respuesta a su Palabra?', 'oracion'],
  ['contemplatio', 'Contemplación (contemplatio)', '¿Qué conversión de la mente, del corazón y de la vida nos pide el Señor?', 'conversion'],
  ['actio', 'Acción (actio)', 'La lectio divina «no termina su proceso hasta que no se llega a la acción (actio), que mueve la vida del creyente a convertirse en don para los demás por la caridad».', 'proposito'],
]
const ROTULOS_LECTIO = { frase: 'La palabra o frase que me tocó', oracion: 'Mi oración', conversion: 'Lo que el Señor me pide', proposito: 'Mi propósito' }
async function vistaLectio(f) {
  const c = dia(f)
  const lect = await lecturasDelDia(f, c)
  const ev = evangelioDe(lect)
  const nota = (await db.leer('notas', 'lectio:' + f)) || {}
  return `<header class="cabecera"><h1>Lectio divina</h1>${sello('santaSede', 'Verbum Domini, 87')}</header>
  <p class="nota">${esc(fmtLarga(f))} · ${esc(c.titulo)}</p>
  <section class="tarjeta"><h2>El Evangelio</h2>
    ${ev ? `<p>${chipCita(ev, `#/lectio/${f}`)}</p>${lect ? sello(lect.sello, lect.extra) : ''}` : '<p>No hay cita del Evangelio para este día. Puedes escribirla aquí:</p>'}
    <label class="campo">Cita que vas a meditar<input id="lx-cita" value="${esc(nota.cita || ev || '')}" autocomplete="off"></label>
  </section>
  <ol class="pasos-lectio">
    ${PASOS_LECTIO.map(([k, t, p, campo]) => `<li class="tarjeta"><h2>${esc(t)}</h2><p class="pregunta">${esc(p)}</p>
      ${campo ? `<label class="campo">${esc(ROTULOS_LECTIO[campo])}<textarea rows="3" data-campo="${campo}">${esc(nota[campo] || '')}</textarea></label>` : '<p class="nota">Lee despacio, si puedes dos veces. Fíjate en quién habla, qué pasa y qué palabras se repiten.</p>'}</li>`).join('')}
  </ol>
  <p class="nota" id="lx-estado" aria-live="polite">${nota.actualizado ? 'Guardado en tu cuaderno.' : 'Lo que escribas se guarda solo en tu teléfono.'}</p>
  <p class="enlaces">${enlaceExterno('Verbum Domini, 87 (vatican.va)', ENLACES.verbumDomini)}</p>`
}

// ---------- Vista: cuaderno ----------
async function vistaCuaderno() {
  const notas = await db.todo('notas')
  const items = Object.entries(notas).filter(([k, v]) => /^(lectio|examen):\d{4}-\d{2}-\d{2}$/.test(k) && v && /^\d{4}-\d{2}-\d{2}$/.test(v.fecha))
    .map(([k, v]) => ({ k, tipo: k.split(':')[0], ...v })).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
  return `<header class="cabecera"><h1>Mi cuaderno</h1>${sello('tuyo')}</header>
  ${items.length ? items.map(n => `<article class="tarjeta">
    <div class="tarjeta-cab"><h2>${n.tipo === 'lectio' ? 'Lectio divina' : 'Examen de la noche'}</h2><span class="nota">${esc(fmtLarga(n.fecha))}</span></div>
    ${n.cita ? `<p>${chipCita(n.cita, '#/cuaderno')}</p>` : ''}
    <dl class="ordo">${['frase', 'oracion', 'conversion', 'proposito'].filter(x => n[x]).map(x => `<dt>${esc(ROTULOS_LECTIO[x])}</dt><dd>${esc(n[x])}</dd>`).join('')}</dl>
    ${n.tipo === 'lectio' ? `<a class="boton-sec" href="#/lectio/${esc(n.fecha)}">Abrir</a>` : ''}
  </article>`).join('') : '<p class="vacio">Todavía no has escrito nada. Cuando hagas la lectio divina o el examen, lo que anotes aparecerá aquí.</p>'}`
}

// ---------- Vista: lector de la Biblia (dentro de la app, con conexión) ----------
function vistaLeer(params) {
  const cita = params.get('c') || ''
  const a = analizar(sinResponsorio(cita))
  if (!a) return `<p class="vacio">No se reconoce la cita «${esc(cita)}».</p>`
  estado.lectorInicio = history.length
  return `<div class="lector">
    <div class="lector-barra">
      <button type="button" class="boton-sec" data-accion="volver" aria-label="Volver">‹</button>
      <div class="lector-cita"><strong>${esc(cita)}</strong><span>${esc(a.libro)} · Biblia de la CEE</span></div>
      ${enlaceExterno('Navegador', a.url, 'boton-sec')}
    </div>
    ${navigator.onLine ? `<iframe class="lector-marco" src="${esc(a.url)}" title="Sagrada Biblia, versión oficial de la CEE: ${esc(cita)}" referrerpolicy="no-referrer"></iframe>`
      : `<div class="tarjeta"><h2>Sin conexión</h2><p>La Biblia se abre desde el sitio de la Conferencia Episcopal Española y ahora no hay conexión.</p><p class="cita-grande">${esc(cita)}</p><p>Puedes leerla en tu Biblia impresa. Busca el libro de ${esc(a.libro)}, capítulo ${a.capitulo}.</p></div>`}
  </div>`
}

// ---------- Vista: ajustes ----------
async function vistaAjustes() {
  const a = estado.ajustes
  const ordos = Object.values(estado.ordos).sort((x, y) => y.meta.anioLiturgico - x.meta.anioLiturgico)
  return `<header class="cabecera"><h1>Ajustes</h1></header>
  ${estado.instalar ? '<section class="tarjeta"><h2>Instalar la app</h2><p>Instálala para abrirla desde la pantalla de inicio y usarla sin conexión.</p><button type="button" class="boton" data-accion="instalar">Instalar</button></section>' : ''}
  <section class="tarjeta"><h2>Lectura</h2>
    <fieldset class="opciones"><legend>Tema</legend>
      ${[['sistema', 'Como el teléfono'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([v, t]) => `<label><input type="radio" name="tema" value="${v}" ${a.tema === v ? 'checked' : ''}> ${t}</label>`).join('')}
    </fieldset>
    <label class="campo">Tamaño de la letra: <output id="letra-val">${esc(a.letra)}%</output><input type="range" id="letra" min="85" max="150" step="5" value="${esc(a.letra)}"></label>
  </section>
  <section class="tarjeta"><h2>Horario de oración</h2><p class="nota">Para la tarjeta «Ahora». Hora de Bogotá.</p>
    <div class="horario">${ORDEN_HORAS.map(k => `<label class="campo">${esc(NOMBRES_HORAS[k][0])}<input type="time" data-hora="${k}" value="${esc(a.horario[k])}"></label>`).join('')}</div>
    <button type="button" class="boton-sec" data-accion="horario-reset">Volver a los horarios de siempre</button>
  </section>
  <section class="tarjeta"><h2>Mi Ordo</h2>
    <p class="nota">Elige en tu teléfono la transcripción del Ordo colombiano en Markdown (.md). La app la lee aquí mismo y no la envía a ningún lugar. Con ella verás las lecturas y los datos oficiales de cada día.</p>
    ${ordos.length ? `<ul class="lista-ordos">${ordos.map(o => `<li><strong>Ordo ${esc(o.meta.anioLiturgico)}</strong>: ${esc(o.meta.dias)} días, del ${esc(fmtCorta(o.meta.desde))} al ${esc(fmtCorta(o.meta.hasta))}. <a href="#/diferencias">${esc(o.diferencias.length)} diferencias con el cálculo</a> <button type="button" class="boton-texto" data-accion="quitar-ordo" data-anio="${esc(o.meta.anioLiturgico)}">Quitar</button></li>`).join('')}</ul>` : '<p>Aún no has importado ningún Ordo.</p>'}
    <label class="boton boton-archivo">Importar Ordo<input type="file" id="archivo-ordo" class="archivo"></label>
    <p class="nota" id="ordo-estado" aria-live="polite"></p>
  </section>
  <section class="tarjeta"><h2>Copia de seguridad</h2>
    <p class="nota">Guarda en un archivo tus ajustes, tu cuaderno y tu Ordo importado. Si escribes una frase, el archivo queda protegido y solo se abre con esa frase. Si la olvidas, no se puede recuperar.</p>
    <label class="campo">Frase para proteger la copia (opcional)<input type="password" id="frase1" autocomplete="new-password"></label>
    <label class="campo">Repite la frase<input type="password" id="frase2" autocomplete="new-password"></label>
    <label class="casilla"><input type="checkbox" id="incluir-ordo" checked> Incluir mi Ordo importado</label>
    <button type="button" class="boton" data-accion="copia">Guardar copia</button>
    <div id="copia-lista"></div>
    <hr>
    <label class="boton-sec boton-archivo">Restaurar una copia<input type="file" id="archivo-copia" class="archivo"></label>
    <div id="restaurar"></div>
  </section>
  <section class="tarjeta"><h2>Fuentes y privacidad</h2>
    <p>Cada dato lleva un sello con su procedencia. Toca un sello para ver de dónde sale.</p>
    <a class="boton-sec" href="#/fuentes">Ver todas las fuentes</a>
    <p class="nota">Todo se guarda en este teléfono. La app no tiene cuentas, anuncios ni rastreo, y no envía tus datos a ningún servidor ni a una inteligencia artificial. Solo se conecta a otro sitio cuando tocas un enlace, por ejemplo una cita bíblica.</p>
  </section>
  <section class="tarjeta"><h2>Acerca de</h2>
    <p><strong>${esc(APP.nombre)}</strong> · versión ${esc(APP.version)} (${esc(fmtCorta(APP.fechaVersion))})</p>
    ${NOVEDADES.map(n => `<details><summary>Novedades de la versión ${esc(n.version)}</summary><ul>${n.cambios.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}
  </section>`
}

function vistaFuentes() {
  return `<header class="cabecera"><h1>Fuentes</h1></header>
  <p class="nota">Lo que muestra la app y de dónde sale. Los textos litúrgicos y bíblicos oficiales no se copian en la app: se enlazan a su fuente.</p>
  ${FUENTES.map(x => `<section class="tarjeta"><div class="tarjeta-cab"><h2>${esc(x.titulo)}</h2>${sello(x.sello)}</div><p>${esc(x.detalle)}</p>
    ${x.enlaces.length ? `<p class="enlaces">${x.enlaces.map(([t, u]) => enlaceExterno(t, u)).join(' ')}</p>` : ''}</section>`).join('')}
  <section class="tarjeta"><h2>Sellos</h2><dl class="ordo">${Object.values(SELLOS).map(s => `<dt><span class="sello sello-${s.tono}">${esc(s.texto)}</span></dt><dd>${esc(s.ayuda)}</dd>`).join('')}</dl></section>`
}

function vistaDiferencias() {
  const ordos = Object.values(estado.ordos)
  if (!ordos.length) return '<header class="cabecera"><h1>Diferencias</h1></header><p class="vacio">Importa un Ordo para compararlo con el calendario calculado.</p>'
  return `<header class="cabecera"><h1>Diferencias con el Ordo</h1></header>
  <p class="nota">Días en que tu Ordo y el cálculo de la app no coinciden. Para tu uso, manda el Ordo. Algunas diferencias son erratas del Ordo o de su transcripción. Conviene revisarlas una por una.</p>
  ${ordos.map(o => `<section class="tarjeta"><h2>Ordo ${esc(o.meta.anioLiturgico)}</h2>${o.diferencias.length ? `<ul class="lista-difs">${o.diferencias.map(d => `<li><a href="#/dia/${esc(d.fecha)}">${esc(fmtLarga(d.fecha))}</a> · <strong>${esc(d.campo)}</strong><br>Ordo: ${esc(d.ordo)}<br>Cálculo: ${esc(d.calculado)}</li>`).join('')}</ul>` : '<p>Sin diferencias.</p>'}</section>`).join('')}`
}

// ---------- Enrutador ----------
const RUTAS = [
  [/^#\/hoy$/, () => vistaDia(hoy(), true), 'hoy'],
  [/^#\/dia\/(\d{4}-\d{2}-\d{2})$/, m => vistaDia(m[1], m[1] === hoy()), 'hoy'],
  [/^#\/calendario(?:\/(\d{4}-\d{2}))?$/, m => vistaCalendario(m[1]), 'calendario'],
  [/^#\/orar$/, vistaOrar, 'orar'],
  [/^#\/examen$/, vistaExamen, 'orar'],
  [/^#\/lectio\/(\d{4}-\d{2}-\d{2})$/, m => vistaLectio(m[1]), 'orar'],
  [/^#\/cuaderno$/, vistaCuaderno, 'orar'],
  [/^#\/leer$/, (m, p) => vistaLeer(p), null],
  [/^#\/ajustes$/, vistaAjustes, 'ajustes'],
  [/^#\/fuentes$/, vistaFuentes, 'ajustes'],
  [/^#\/diferencias$/, vistaDiferencias, 'ajustes'],
]
async function mostrar() {
  if (alSalir) { const f = alSalir; alSalir = null; f() }  // guarda lo pendiente de la pantalla anterior
  const dialogo = $('#dialogo'); if (dialogo.open) dialogo.close()
  const id = ++estado.renderId
  const [ruta, consulta] = (location.hash || '#/hoy').split('?')
  const params = new URLSearchParams(consulta || '')
  const encontrada = RUTAS.find(([re]) => re.test(ruta))
  if (!encontrada) { location.replace('#/hoy'); return }
  const [re, fn, pestana] = encontrada
  let html
  try { html = await fn(ruta.match(re), params) } catch (e) { console.error(e); html = `<p class="vacio">Algo salió mal al mostrar esta pantalla: ${esc(e.message)}</p>` }
  if (id !== estado.renderId) return
  document.body.classList.toggle('modo-noche', ruta === '#/examen')
  document.body.classList.toggle('modo-lector', ruta === '#/leer')
  const main = $('#principal')
  main.innerHTML = html
  estado.rutaMostrada = location.hash || '#/hoy'
  estado.diaMostrado = hoy()
  $$('.pestanas a').forEach(a => a.setAttribute('aria-current', a.dataset.pestana === pestana ? 'page' : 'false'))
  $('.pestanas').hidden = pestana === null
  window.scrollTo(0, 0)
  const h1 = $('h1', main)
  if (h1 && mostrar.yaMostrado) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }) }
  mostrar.yaMostrado = true
  vincular(ruta)
}

// ---------- Eventos ----------
let alSalir = null  // función que guarda lo pendiente antes de salir de una pantalla
function vincular(ruta) {
  if (ruta.startsWith('#/lectio/')) {
    const f = ruta.slice(9)
    const campos = $$('[data-campo]'), cita = $('#lx-cita'), estadoTexto = $('#lx-estado')
    let t
    const guardarLectio = async () => {
      clearTimeout(t)
      alSalir = null
      const nota = { fecha: f, cita: cita.value.trim(), actualizado: new Date().toISOString() }
      campos.forEach(x => { nota[x.dataset.campo] = x.value.trim() })
      const vacia = !['frase', 'oracion', 'conversion', 'proposito'].some(k => nota[k])
      if (vacia) await db.borrar('notas', 'lectio:' + f); else await db.guardar('notas', 'lectio:' + f, nota)
      if (estadoTexto.isConnected) estadoTexto.textContent = vacia ? 'Lo que escribas se guarda solo en tu teléfono.' : 'Guardado en tu cuaderno.'
    }
    const programar = () => { clearTimeout(t); t = setTimeout(guardarLectio, 500); alSalir = guardarLectio }
    campos.concat(cita).forEach(x => x.addEventListener('input', programar))
  }
  if (ruta === '#/ajustes') {
    $$('input[name="tema"]').forEach(x => x.addEventListener('change', () => { estado.ajustes.tema = x.value; guardarAjustes() }))
    const l = $('#letra')
    l.addEventListener('input', () => { $('#letra-val').textContent = l.value + '%'; estado.ajustes.letra = Number(l.value); aplicarApariencia() })
    l.addEventListener('change', guardarAjustes)
    $$('[data-hora]').forEach(x => x.addEventListener('change', () => { if (/^\d{2}:\d{2}$/.test(x.value)) { estado.ajustes.horario[x.dataset.hora] = x.value; guardarAjustes() } }))
    $('#archivo-ordo').addEventListener('change', e => { const a = e.target.files[0]; e.target.value = ''; importarOrdo(a) })
    $('#archivo-copia').addEventListener('change', e => { const a = e.target.files[0]; e.target.value = ''; prepararRestauracion(a) })
  }
}

// Volver desde el lector: deshace también lo que se haya navegado dentro de la Biblia
function volverDelLector() {
  const destino = new URLSearchParams((location.hash.split('?')[1]) || '').get('v') || ''
  const seguro = /^#\/[\w\/-]*$/.test(destino) ? destino : '#/hoy'
  const pasos = history.length - (estado.lectorInicio || history.length) + 1
  if (history.length > 1 && pasos >= 1) history.go(-pasos)
  else location.replace(seguro)
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-accion]')
  if (!b) return
  const acc = b.dataset.accion
  if (acc === 'ayuda') return mostrarAyuda(b.dataset.texto)
  if (acc === 'volver') return volverDelLector()
  if (acc === 'instalar' && estado.instalar) {
    const ev = estado.instalar
    estado.instalar = null  // el aviso de instalación solo se puede usar una vez
    ev.prompt()
    await ev.userChoice.catch(() => { })
    return mostrar()
  }
  if (acc === 'paso-sig' || acc === 'paso-ant') {
    const actual = b.closest('.paso'); const i = Number(actual.dataset.paso) + (acc === 'paso-sig' ? 1 : -1)
    actual.classList.remove('activo'); const sig = $(`.paso[data-paso="${i}"]`); sig.classList.add('activo'); $('h2', sig).setAttribute('tabindex', '-1'); $('h2', sig).focus()
    return
  }
  if (acc === 'examen-fin') {
    const f = hoy(); const prop = $('#ex-proposito').value.trim()
    await db.guardar('registro', 'examen:' + f, { fecha: f, hora: new Date().toISOString() })
    if (prop) await db.guardar('notas', 'examen:' + f, { fecha: f, proposito: prop, actualizado: new Date().toISOString() })
    else await db.borrar('notas', 'examen:' + f)
    aviso('Examen terminado. Que descanses en paz.')
    return location.assign('#/orar')
  }
  if (acc === 'horario-reset') { estado.ajustes.horario = { ...HORARIO_PREDETERMINADO }; await guardarAjustes(); return mostrar() }
  if (acc === 'quitar-ordo') {
    if (!/^\d{4}$/.test(b.dataset.anio)) return
    if (!confirm(`¿Quitar el Ordo ${b.dataset.anio} de la app? Tu archivo original no se borra.`)) return
    await db.borrar('ordo', 'anio:' + b.dataset.anio); delete estado.ordos[b.dataset.anio]; return mostrar()
  }
  if (acc === 'copia') return guardarCopia().catch(err => aviso('No se pudo guardar la copia: ' + err.message))
  if (acc === 'restaurar') return restaurarCopia()
})

// Tocar la pestaña de la pantalla que ya está abierta la actualiza (por ejemplo, Hoy)
$$('.pestanas a').forEach(a => a.addEventListener('click', () => { if (a.getAttribute('href') === location.hash) mostrar() }))
// El enlace «Ir al contenido» no debe cambiar de pantalla
$('.saltar').addEventListener('click', e => { e.preventDefault(); $('#principal').focus() })

// ---------- Importar Ordo ----------
async function importarOrdo(archivo) {
  if (!archivo) return
  const st = $('#ordo-estado')
  st.textContent = 'Leyendo el archivo…'
  try {
    const texto = await archivo.text()
    const dias = leerOrdo(texto)
    const o = prepararOrdo(dias, archivo.name)
    o.diferencias = compararConCalculo(o.porFecha)
    await db.guardar('ordo', 'anio:' + o.meta.anioLiturgico, o)
    estado.ordos[o.meta.anioLiturgico] = o
    await db.pedirPersistencia()
    aviso(`Ordo ${o.meta.anioLiturgico} importado: ${o.meta.dias} días.`)
    mostrar()
  } catch (e) { if (st.isConnected) st.textContent = 'No se pudo leer el Ordo: ' + e.message }
}

// ---------- Copia de seguridad ----------
async function guardarCopia() {
  const f1 = $('#frase1').value, f2 = $('#frase2').value
  if (f1 !== f2) return aviso('Las dos frases no coinciden.')
  $('#copia-lista').innerHTML = '<p class="nota">Preparando la copia…</p>'
  const datos = { ajustes: await db.todo('ajustes'), notas: await db.todo('notas'), registro: await db.todo('registro') }
  if ($('#incluir-ordo').checked) datos.ordo = await db.todo('ordo')
  const texto = await empaquetar(datos, f1 || null)
  const base = `orar-y-amar-copia-${hoy()}${f1 ? '-protegida' : ''}`
  const blob = new Blob([texto], { type: 'application/json' })
  // Android solo comparte algunos tipos de archivo: la copia se envía como texto (el contenido es el mismo)
  const archivo = new File([texto], base + '.txt', { type: 'text/plain' })
  if (guardarCopia.url) URL.revokeObjectURL(guardarCopia.url)
  const url = guardarCopia.url = URL.createObjectURL(blob)
  const puedeCompartir = !!(navigator.canShare && navigator.canShare({ files: [archivo] }))
  $('#copia-lista').innerHTML = `<p>Copia lista (${Math.max(1, Math.round(blob.size / 1024))} KB)${f1 ? ', protegida con tu frase' : ''}.</p>
    <div class="botones"><a class="boton" href="${url}" download="${esc(base)}.json">Descargar</a>${puedeCompartir ? '<button type="button" class="boton-sec" id="compartir-copia">Enviar a…</button>' : ''}</div>`
  if (puedeCompartir) $('#compartir-copia').onclick = () => navigator.share({ files: [archivo], title: 'Copia de ' + APP.nombre }).catch(err => { if (err.name !== 'AbortError') aviso('No se pudo enviar: descárgala y compártela desde Archivos.') })
  $('#frase1').value = $('#frase2').value = ''
}
let copiaPendiente = null
async function prepararRestauracion(archivo) {
  if (!archivo) return
  const zona = $('#restaurar')
  try {
    copiaPendiente = leerCabecera(await archivo.text())
    const creado = /^\d{4}-\d{2}-\d{2}/.test(copiaPendiente.creado || '') ? fmtLarga(copiaPendiente.creado.slice(0, 10)) : 'fecha desconocida'
    zona.innerHTML = `<p>Copia del ${esc(creado)}${copiaPendiente.cifrado ? ', protegida con frase' : ''}. Restaurarla reemplaza los datos actuales de la app.</p>
      ${copiaPendiente.cifrado ? '<label class="campo">Frase de la copia<input type="password" id="frase-restaurar" autocomplete="current-password"></label>' : ''}
      <button type="button" class="boton" data-accion="restaurar">Restaurar</button>`
  } catch (e) { zona.innerHTML = `<p>${esc(e.message)}</p>` }
}
// Deja solo datos con la forma esperada (una copia puede venir modificada)
function limpiarCopia(datos) {
  if (!datos || typeof datos !== 'object') throw new Error('La copia no tiene datos válidos.')
  const r = {}
  if (datos.ajustes && typeof datos.ajustes === 'object') r.ajustes = { principal: datos.ajustes.principal }
  const texto = v => typeof v === 'string' ? v.slice(0, 20000) : undefined
  if (datos.notas && typeof datos.notas === 'object') {
    r.notas = {}
    for (const [k, v] of Object.entries(datos.notas)) {
      if (!/^(lectio|examen):\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== 'object') continue
      r.notas[k] = { fecha: k.split(':')[1], actualizado: texto(v.actualizado) }
      for (const c of ['cita', 'frase', 'oracion', 'conversion', 'proposito']) if (texto(v[c])) r.notas[k][c] = texto(v[c])
    }
  }
  if (datos.registro && typeof datos.registro === 'object') {
    r.registro = {}
    for (const [k, v] of Object.entries(datos.registro)) if (/^examen:\d{4}-\d{2}-\d{2}$/.test(k)) r.registro[k] = { fecha: k.split(':')[1], hora: texto(v && v.hora) }
  }
  if (datos.ordo && typeof datos.ordo === 'object') {
    r.ordo = {}
    for (const [k, v] of Object.entries(datos.ordo)) if (/^anio:\d{4}$/.test(k) && ordoValido(v)) r.ordo[k] = v
  }
  return r
}
async function restaurarCopia() {
  if (!copiaPendiente) return
  let st = $('#restaurar-estado')
  if (!st) { $('#restaurar').insertAdjacentHTML('beforeend', '<p class="nota" id="restaurar-estado" aria-live="polite"></p>'); st = $('#restaurar-estado') }
  st.textContent = 'Comprobando la copia…'
  try {
    const datos = limpiarCopia(await desempaquetar(copiaPendiente, ($('#frase-restaurar') || {}).value))
    for (const almacen of db.ALMACENES) if (datos[almacen]) await db.guardarVarios(almacen, datos[almacen], true)
    copiaPendiente = null
    await cargarEstado()
    aviso('Copia restaurada.')
    mostrar()
  } catch (e) { if (st.isConnected) st.textContent = e.message }
}

// ---------- Mantener «Hoy» al día ----------
// Una app instalada se reanuda sin recargarse: al volver a ella se actualiza el día y la Hora que toca
function refrescar() {
  if (document.visibilityState !== 'visible') return
  const ruta = location.hash || '#/hoy'
  if (ruta === '#/hoy' && estado.diaMostrado !== hoy()) return mostrar()
  const tarjeta = $('.tarjeta-ahora')
  if (ruta === '#/hoy' && tarjeta && !tarjeta.contains(document.activeElement)) {
    const f = hoy(); const o = ordoDeFecha(f)
    const principal = o ? (o.entradas.find(e => !e.vigilia) || o.entradas[0]) : null
    tarjeta.outerHTML = tarjetaAhora(principal)
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && alSalir) { const f = alSalir; alSalir = null; f() }
  else refrescar()
})
setInterval(refrescar, 60000)

// ---------- Inicio ----------
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); estado.instalar = e
  if (['#/hoy', '#/ajustes', ''].includes(location.hash)) mostrar()
})
window.addEventListener('appinstalled', () => { estado.instalar = null })
window.addEventListener('hashchange', mostrar)
window.addEventListener('online', () => document.body.classList.remove('sin-red'))
window.addEventListener('offline', () => document.body.classList.add('sin-red'))
if (!navigator.onLine) document.body.classList.add('sin-red')

function ofrecerActualizacion() {
  const w = estado.nuevaVersion
  if (w) aviso('Hay una versión nueva de la app.', { texto: 'Actualizar', fn: () => { estado.pidioActualizar = true; w.postMessage('activar') } })
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const nueva = w => { estado.nuevaVersion = w; ofrecerActualizacion() }
    if (reg.waiting && navigator.serviceWorker.controller) nueva(reg.waiting)
    reg.addEventListener('updatefound', () => {
      const w = reg.installing
      w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) nueva(w) })
    })
  }).catch(() => { })
  // Se recarga al cambiar de versión (no la primera vez que se instala la app)
  const habiaVersion = !!navigator.serviceWorker.controller
  let recargando = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if ((habiaVersion || estado.pidioActualizar) && !recargando) { recargando = true; location.reload() }
  })
}

cargarEstado().catch(() => { }).then(mostrar)
