// Lee la transcripción en Markdown del Ordo colombiano que la persona elige en su teléfono.
// Todo ocurre en el dispositivo: el archivo no se envía a ningún lugar. El Ordo es una publicación
// de la Conferencia Episcopal de Colombia; la app solo lo lee para uso personal de quien lo importa.
import { dia } from './calendario.js'

const MESES = { ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8, SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12 }
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

// Devuelve la lista de entradas por día (puede haber dos entradas para una fecha: vigilia y día)
export function leerOrdo(texto) {
  const lineas = texto.replace(/\r\n?/g, '\n').split('\n')
  let mes = null, anio = null, tiempo = null
  const dias = []
  let cur = null, seccion = null
  const cerrar = () => { if (cur) { dias.push(cur); cur = null } }
  for (const bruto of lineas) {
    const linea = bruto.replace(/\s+$/, '')
    if (/^--- Página/.test(linea)) continue
    let m
    if ((m = linea.match(/^## ([A-ZÁÉÍÓÚÑ]+) (\d{4})\s*$/)) && MESES[m[1]]) { cerrar(); mes = MESES[m[1]]; anio = Number(m[2]); continue }
    if ((m = linea.match(/^## (Tiempo .+|Sagrado Triduo Pascual.*)$/))) { cerrar(); tiempo = m[1].trim(); continue }
    if ((m = linea.match(/^### (\d{1,2}) ([A-Za-zÁÉÍÓÚáéíóúñ]+)\.?(.*)$/)) && mes) {
      cerrar()
      const d = Number(m[1])
      const trozos = (m[2] + m[3]).split(' · ').map(s => s.trim())
      const cab = trozos[0]
      const color = trozos.length > 1 ? trozos[trozos.length - 1] : null
      const grado = trozos.length > 2 ? trozos.slice(1, -1).join(' · ') : null
      const fecha = new Date(Date.UTC(anio, mes - 1, d))
      const iso = fecha.toISOString().slice(0, 10)
      const ds = DIAS.find(w => cab.startsWith(w)) || null
      cur = { fecha: iso, cabecera: cab, grado, color, tiempo, celebracion: null, precepto: false, misa: [], oficio: [], notas: [], diaSemanaOk: ds === DIAS[fecha.getUTCDay()] }
      seccion = null
      continue
    }
    if (!cur) continue
    if (/^## /.test(linea)) { cerrar(); continue }
    if (/^#### \(Día de precepto\)/.test(linea)) { cur.precepto = true; continue }
    if ((m = linea.match(/^\*\*(Misa|Oficio|Notas)\*\*\s*$/))) { seccion = m[1].toLowerCase(); continue }
    if (!seccion && (m = linea.match(/^\*\*(.+)\*\*\s*$/))) { cur.celebracion = cur.celebracion ? cur.celebracion + ' / ' + m[1] : m[1]; continue }
    if (!linea.trim()) continue
    if (seccion === 'misa') cur.misa.push(linea.trim())
    else if (seccion === 'oficio') cur.oficio.push(linea.trim())
    else if (seccion === 'notas') cur.notas.push(linea.replace(/^-\s*/, '').replace(/^\\\+/, '+').trim())
  }
  cerrar()
  for (const d of dias) {
    const texto = d.misa.join(' ').replace(/\s+/g, ' ')
    const lec = texto.match(/Leccionario[^:]*:\s*(.+)$/)
    d.leccionario = (texto.match(/(Leccionario[^:]*):/) || [])[1] || null
    d.lecturas = lec ? lec[1].replace(/\.\s*$/, '').split(/\s\/\s/).map(s => s.trim()).filter(Boolean) : []
    d.rubricaMisa = texto.split(/Leccionario[^:]*:/)[0].trim() || null
    const salt = d.oficio.join(' ').match(/Salt\.\s*(\d)ª\s*semana/)
    d.salterio = salt ? Number(salt[1]) : null
    d.vigilia = /VIGILIA/i.test((d.celebracion || '') + ' ' + d.cabecera) && !/EN EL D[IÍ]A/i.test(d.cabecera)
  }
  return dias
}

// Agrupa por fecha y calcula, para cada día, la clave litúrgica (para reutilizar citas en otro año)
export function prepararOrdo(dias, nombreArchivo) {
  const porFecha = {}
  for (const d of dias) (porFecha[d.fecha] = porFecha[d.fecha] || []).push(d)
  const fechas = Object.keys(porFecha).sort()
  if (!fechas.length) throw new Error('No se encontraron días con el formato esperado (### 1 Lunes · …).')
  // año litúrgico: el que contiene la mayoría de los días
  const anios = {}
  for (const f of fechas) { const a = Number(f.slice(0, 4)) + (f.slice(5) >= '11-27' ? 1 : 0); anios[a] = (anios[a] || 0) + 1 }
  const anioLit = Number(Object.entries(anios).sort((a, b) => b[1] - a[1])[0][0])
  const porClave = {}
  for (const f of fechas) {
    const c = dia(f)
    const principal = porFecha[f].find(x => !x.vigilia) || porFecha[f][0]
    if (principal.lecturas.length >= 2) {
      const k = c.clave.tipo + ':' + c.clave.id
      if (!porClave[k]) porClave[k] = { fecha: f, lecturas: principal.lecturas, dependeCiclo: !!c.clave.dependeCiclo, ciclo: c.cicloDominical, anioFerial: c.cicloFerial }
    }
  }
  return {
    meta: { anioLiturgico: anioLit, desde: fechas[0], hasta: fechas[fechas.length - 1], dias: fechas.length, archivo: nombreArchivo || null, importado: new Date().toISOString() },
    porFecha, porClave,
  }
}

const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const COLORES = ['blanco', 'rojo', 'morado', 'verde', 'rosado']
const colores = s => COLORES.filter(c => norm(s).includes(c))

// Compara el Ordo importado con el calendario calculado y devuelve las diferencias
export function compararConCalculo(porFecha) {
  const difs = []
  for (const [f, entradas] of Object.entries(porFecha)) {
    const o = entradas.find(x => !x.vigilia) || entradas[0]
    const c = dia(f)
    const oc = colores(o.color), cc = colores(c.colorNombre)
    if (oc.length && !(oc.every(x => cc.includes(x)) && cc.every(x => oc.includes(x) || x === 'rosado')))
      difs.push({ fecha: f, campo: 'color', ordo: o.color, calculado: c.colorNombre })
    if (o.salterio && c.salterio && o.salterio !== c.salterio)
      difs.push({ fecha: f, campo: 'salterio', ordo: `semana ${o.salterio}`, calculado: `semana ${c.salterio}` })
    if (o.celebracion && c.celebracion) {
      const palabras = norm(o.celebracion).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 4 && !['santos', 'santa', 'santo', 'virgen', 'maria', 'senor', 'bienaventurada', 'nuestro'].includes(w))
      if (palabras.length && !palabras.slice(0, 2).some(w => norm(c.celebracion).includes(w)))
        difs.push({ fecha: f, campo: 'celebración', ordo: o.celebracion, calculado: c.celebracion })
    }
  }
  return difs.sort((a, b) => a.fecha.localeCompare(b.fecha))
}
