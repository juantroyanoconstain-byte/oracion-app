// Almacenamiento local en el teléfono (IndexedDB). Nada sale del dispositivo.
const NOMBRE = 'orar-y-amar'
const VERSION = 1
export const ALMACENES = ['ajustes', 'ordo', 'notas', 'registro']

let dbPromesa = null
function abrir() {
  if (dbPromesa) return dbPromesa
  dbPromesa = new Promise((resolve, reject) => {
    const req = indexedDB.open(NOMBRE, VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      for (const a of ALMACENES) if (!db.objectStoreNames.contains(a)) db.createObjectStore(a)
    }
    req.onsuccess = () => {
      const db = req.result
      // Si otra pestaña abre una versión nueva de la base de datos, esta se cierra para no bloquearla
      db.onversionchange = () => { db.close(); dbPromesa = null }
      resolve(db)
    }
    req.onerror = () => { dbPromesa = null; reject(req.error) }
    req.onblocked = () => { dbPromesa = null; reject(new Error('Cierra las otras pestañas de la app y vuelve a abrirla.')) }
  })
  return dbPromesa
}

// Ejecuta escrituras en una transacción y espera a que termine
function tx(almacen, modo, fn) {
  return abrir().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(almacen, modo)
    fn(t.objectStore(almacen))
    t.oncomplete = () => resolve()
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  }))
}

const pedir = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error) })

export async function leer(almacen, clave) {
  const db = await abrir()
  return pedir(db.transaction(almacen).objectStore(almacen).get(clave))
}
export function guardar(almacen, clave, valor) {
  return tx(almacen, 'readwrite', s => { s.put(valor, clave) })
}
export function borrar(almacen, clave) {
  return tx(almacen, 'readwrite', s => { s.delete(clave) })
}
export function vaciar(almacen) {
  return tx(almacen, 'readwrite', s => { s.clear() })
}
// Todas las entradas de un almacén como objeto { clave: valor }
export async function todo(almacen) {
  const db = await abrir()
  const s = db.transaction(almacen).objectStore(almacen)
  const [claves, valores] = await Promise.all([pedir(s.getAllKeys()), pedir(s.getAll())])
  const r = {}
  claves.forEach((k, i) => { r[k] = valores[i] })
  return r
}
// Escribe muchas entradas de una vez (importación del Ordo, restauración de copia)
export function guardarVarios(almacen, objeto, vaciarAntes = false) {
  return tx(almacen, 'readwrite', s => {
    if (vaciarAntes) s.clear()
    for (const [k, v] of Object.entries(objeto)) s.put(v, k)
  })
}

// Pide al navegador que no borre los datos si falta espacio (cuando lo permite)
export async function pedirPersistencia() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist() } catch { }
  return false
}
