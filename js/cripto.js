// Copia de seguridad: un archivo JSON que puede ir protegido con una frase (PBKDF2 + AES-GCM, en el teléfono).
const ITER = 600000 // PBKDF2-SHA256, recomendación OWASP 2023
// Base64 por trozos (un archivo grande no cabe en una sola llamada)
const b64 = buf => {
  const u = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000))
  return btoa(s)
}
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))

async function clave(frase, sal, iteraciones = ITER) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(frase.normalize('NFC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteraciones }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

// Datos -> texto del archivo
export async function empaquetar(datos, frase) {
  const cabecera = { app: 'orar-y-amar', formato: 1, creado: new Date().toISOString() }
  if (!frase) return JSON.stringify({ ...cabecera, cifrado: false, datos })
  const sal = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const k = await clave(frase, sal)
  const cif = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(datos)))
  return JSON.stringify({ ...cabecera, cifrado: true, kdf: { alg: 'PBKDF2', hash: 'SHA-256', iteraciones: ITER, sal: b64(sal) }, iv: b64(iv), datos: b64(cif) })
}

export function leerCabecera(texto) {
  let o
  try { o = JSON.parse(texto) } catch { throw new Error('El archivo no es una copia de esta app.') }
  if (!o || o.app !== 'orar-y-amar') throw new Error('El archivo no es una copia de esta app.')
  if (o.formato !== 1) throw new Error('La copia es de una versión que esta app no conoce.')
  return o
}

// Texto del archivo -> datos (pide la frase si la copia está protegida)
export async function desempaquetar(o, frase) {
  if (!o.cifrado) return o.datos
  if (!frase) throw new Error('Esta copia está protegida: escribe su frase.')
  try {
    const it = Number(o.kdf && o.kdf.iteraciones)
    if (!(it >= 100000 && it <= 5000000)) throw new Error('kdf')
    const k = await clave(frase, deB64(o.kdf.sal), it)
    const plano = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(o.iv) }, k, deB64(o.datos))
    return JSON.parse(new TextDecoder().decode(plano))
  } catch { throw new Error('La frase no coincide con la de la copia.') }
}
