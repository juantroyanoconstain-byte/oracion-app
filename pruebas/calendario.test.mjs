// Pruebas del calendario y de los datos incluidos. Uso: node pruebas/calendario.test.mjs
// No usan ningún texto con derechos (ni el Ordo ni el Leccionario): solo fechas, grados y citas.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { dia } from '../js/calendario.js'
import { horaQueToca } from '../js/horas.js'

const raiz = new URL('..', import.meta.url)
const leer = f => JSON.parse(fs.readFileSync(new URL(f, raiz), 'utf8'))
let n = 0
const prueba = (nombre, fn) => { fn(); n++; console.log('✓', nombre) }

// Fechas clave del año litúrgico 2026-2027 en Colombia (cotejadas con la tabla del Ordo colombiano)
const CLAVE = [
  ['2026-11-29', 'I Domingo de Adviento', 'Morado'],
  ['2026-12-08', 'Inmaculada Concepción de la Bienaventurada Virgen María', 'Blanco'],
  ['2026-12-25', 'Natividad del Señor', 'Blanco'],
  ['2026-12-27', 'La Sagrada Familia de Jesús, María y José', 'Blanco'],
  ['2027-01-01', 'Santa María, Madre de Dios', 'Blanco'],
  ['2027-01-03', 'La Epifanía del Señor', 'Blanco'],
  ['2027-01-10', 'El Bautismo del Señor', 'Blanco'],
  ['2027-02-10', 'Miércoles de Ceniza', 'Morado'],
  ['2027-03-21', 'Domingo de Ramos en la Pasión del Señor', 'Rojo'],
  ['2027-03-28', 'Domingo de Pascua de la Resurrección del Señor', 'Blanco'],
  ['2027-04-05', 'Anunciación del Señor (trasladada)', 'Blanco'],
  ['2027-05-09', 'La Ascensión del Señor', 'Blanco'],
  ['2027-05-16', 'Domingo de Pentecostés', 'Rojo'],
  ['2027-05-20', 'Nuestro Señor Jesucristo, Sumo y Eterno Sacerdote', 'Blanco'],
  ['2027-05-23', 'La Santísima Trinidad', 'Blanco'],
  ['2027-05-30', 'El Cuerpo y la Sangre Santísimos de Cristo', 'Blanco'],
  ['2027-06-04', 'Sagrado Corazón de Jesús', 'Blanco'],
  ['2027-07-09', 'Bienaventurada Virgen María del Rosario de Chiquinquirá, Patrona de Colombia', 'Blanco'],
  ['2027-05-03', 'Exaltación de la Santa Cruz', 'Rojo'],          // Calendario Propio de Colombia
  ['2027-05-04', 'Santos Felipe y Santiago, apóstoles', 'Rojo'],
  ['2027-09-14', 'Martes de la 24.ª semana del Tiempo Ordinario', 'Verde'],
  ['2027-11-21', 'Nuestro Señor Jesucristo, Rey del Universo', 'Blanco'],
  ['2027-11-28', 'I Domingo de Adviento', 'Morado'],
]
prueba('fechas clave 2026-2027', () => {
  for (const [f, titulo, color] of CLAVE) {
    const d = dia(f)
    assert.equal(d.titulo, titulo, f)
    assert.ok(d.colorNombre.startsWith(color), `${f}: ${d.colorNombre}`)
  }
})

prueba('ciclos del año que empieza el 29-nov-2026', () => {
  const d = dia('2026-11-29')
  assert.equal(d.cicloDominical, 'B')
  assert.equal(d.cicloFerial, 'I')
  assert.equal(d.salterio, 1)
  assert.equal(d.clave.id, 'ADV-1-0')
})

prueba('lecturas: un registro por día, con citas o con nota', () => {
  const l = leer('data/lecturas-2027.json')
  const fechas = Object.keys(l).sort()
  assert.equal(fechas[0], '2026-11-29')
  assert.equal(fechas[fechas.length - 1], '2027-11-27')
  assert.equal(fechas.length, 364)
  for (const f of fechas) {
    const d = l[f]
    assert.ok(d.m.length || d.nota, f)
    for (const m of d.m) for (const [rot, cita] of m.l) {
      assert.ok(rot && cita, f)
      assert.ok(!cita.includes('?'), `${f}: ${cita}`)
    }
  }
  assert.equal(l['2026-11-29'].m[0].l.find(x => x[0] === 'Evangelio')[1], 'Mc 13,33-37')
  assert.equal(l['2027-03-28'].m[0].l.find(x => x[0] === 'Evangelio')[1], 'Jn 20,1-9 o Lc 24,13-35')
})

prueba('Catecismo del domingo: todos los domingos del ciclo B tienen números', () => {
  const dh = leer('data/dh-ccc.json')
  for (let t = Date.UTC(2026, 10, 29); t <= Date.UTC(2027, 10, 21); t += 7 * 86400000) {
    const d = dia(new Date(t).toISOString().slice(0, 10))
    const r = dh.B[d.clave.id] || dh.S[d.clave.id]
    // El I domingo del T. O. es el Bautismo; el VI del T. O. no se celebra en 2027 (Cuaresma)
    if (['NAV-BAU'].includes(d.clave.id)) continue
    assert.ok(r && r.length, `${d.fecha} ${d.clave.id}`)
  }
})

prueba('intenciones del Papa de diciembre de 2026 a diciembre de 2027', () => {
  const i = leer('data/intenciones.json')
  for (let m = 0; m < 13; m++) {
    const ym = new Date(Date.UTC(2026, 11 + m, 1)).toISOString().slice(0, 7)
    assert.ok(i[ym] && i[ym].titulo && i[ym].texto.startsWith('Oremos'), ym)
  }
  assert.equal(i['2026-12'].titulo, 'Por las familias monoparentales')
})

prueba('lecturas propias: solemnidades de marzo y memorias obligatorias', () => {
  const l = leer('data/lecturas-2027.json')
  const ev = f => l[f].m[0].l.find(x => x[0] === 'Evangelio')[1]
  assert.equal(ev('2027-03-19'), 'Mt 1,16.18-21.24a o Lc 2,41-51a')   // San José en viernes de Cuaresma
  assert.equal(ev('2027-04-05'), 'Lc 1,26-38')                        // Anunciación trasladada
  assert.equal(l['2027-07-29'].m[0].n, 'Lecturas de la memoria')      // Marta, María y Lázaro
  assert.equal(ev('2027-10-02'), 'Mt 18,1-5.10')                      // Ángeles Custodios
  assert.equal(l['2027-05-01'].m[0].n, null)                          // memoria libre: primero la feria
})

prueba('sin conmemoraciones el Miércoles de Ceniza ni en Semana Santa', () => {
  assert.deepEqual(dia('2027-02-10').conmemoraciones, [])
  assert.deepEqual(dia('2027-03-23').conmemoraciones, [])
  assert.ok(dia('2027-03-17').conmemoraciones.length > 0)  // San Patricio, feria de Cuaresma
})

prueba('San Juan Enrique Newman, memoria libre el 9 de octubre', () => {
  assert.ok(dia('2027-10-09').opciones.some(o => o.nombre.startsWith('San Juan Enrique Newman')))
})

prueba('lecturas que cambian según el ciclo no se reutilizan de otro año', () => {
  for (const f of ['2027-03-27', '2027-04-19', '2027-06-04', '2027-08-06', '2027-11-29'])
    assert.equal(dia(f).clave.dependeCiclo, true, f)
})

prueba('Catecismo: todos los números existen (1-2865) y los rangos son crecientes', () => {
  const dh = leer('data/dh-ccc.json')
  for (const ciclo of Object.values(dh)) for (const grupos of Object.values(ciclo)) for (const g of grupos) {
    assert.match(g, /^\d+(-\d+)?(, \d+(-\d+)?)*$/)
    for (const t of g.split(', ')) {
      const [a, b = a] = t.split('-').map(Number)
      assert.ok(a >= 1 && b <= 2865 && b >= a, t)
    }
  }
})

prueba('la Hora que toca', () => {
  assert.equal(horaQueToca(6 * 60).clave, 'laudes')
  assert.equal(horaQueToca(18 * 60).clave, 'visperas')
  assert.equal(horaQueToca(23 * 60).clave, 'completas')
  assert.equal(horaQueToca(2 * 60).clave, 'completas')
})

console.log(`\n${n} pruebas superadas`)
