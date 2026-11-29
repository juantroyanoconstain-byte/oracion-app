// «La Hora que toca»: según la hora de Bogotá, qué Hora de la Liturgia de las Horas corresponde.
// Los horarios son orientativos y se pueden cambiar en Ajustes.
export const HORARIO_PREDETERMINADO = {
  laudes: '05:00', tercia: '09:00', sexta: '12:00', nona: '15:00', visperas: '17:30', completas: '20:30',
}
const NOMBRES = {
  laudes: ['Laudes', 'Oración de la mañana'], tercia: ['Tercia', 'Hora intermedia (media mañana)'], sexta: ['Sexta', 'Hora intermedia (mediodía)'],
  nona: ['Nona', 'Hora intermedia (media tarde)'], visperas: ['Vísperas', 'Oración de la tarde'], completas: ['Completas', 'Oración antes del descanso nocturno'],
}
const ORDEN = ['laudes', 'tercia', 'sexta', 'nona', 'visperas', 'completas']
const aMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
const aTexto = n => `${String(Math.floor(n / 60) % 24).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`

// minutos: minutos desde medianoche en Bogotá
export function horaQueToca(minutos, horario = HORARIO_PREDETERMINADO) {
  const inicios = ORDEN.map(k => aMin(horario[k] || HORARIO_PREDETERMINADO[k]))
  let i = ORDEN.length - 1 // de madrugada: todavía Completas
  for (let j = 0; j < inicios.length; j++) if (minutos >= inicios[j]) i = j
  const clave = ORDEN[i]
  const sig = ORDEN[(i + 1) % ORDEN.length]
  return {
    clave, nombre: NOMBRES[clave][0], descripcion: NOMBRES[clave][1],
    desde: aTexto(inicios[i]), siguiente: { clave: sig, nombre: NOMBRES[sig][0], desde: aTexto(inicios[(i + 1) % ORDEN.length]) },
    noche: clave === 'completas',
  }
}
export { NOMBRES as NOMBRES_HORAS, ORDEN as ORDEN_HORAS }
