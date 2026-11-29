// Vuelca el calendario colombiano calculado para un rango de fechas (para construir los datos de la app).
import { dia, desdeISO, iso, anioLiturgico } from '../js/calendario.js'
const [desde, hasta] = process.argv.slice(2)
const out = []
for (let t = desdeISO(desde); iso(t) <= hasta; t += 86400000) {
  const d = dia(t)
  out.push({ fecha: d.fecha, titulo: d.titulo, celebracion: d.celebracion, grado: d.grado, tiempo: d.tiempo, semana: d.semana, dom: d.esDomingo, opciones: d.opciones.map(o => o.nombre), fuente: d.fuente, clave: d.clave, tras: d.trasladadaDesde || null })
}
const A = anioLiturgico(2026)
console.log(JSON.stringify({ dias: out, A: Object.fromEntries(Object.entries(A).map(([k, v]) => [k, typeof v === 'number' && v > 1e11 ? iso(v) : v])) }))
