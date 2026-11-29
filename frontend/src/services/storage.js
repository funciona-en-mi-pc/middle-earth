/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   storage.js — Lo unico que queda en localStorage: la sesion
   ---------------------------------------------------------
   En la etapa 2 las nueve tablas vivian aqui. En la etapa 3
   los datos estan en MySQL y llegan por la API, asi que este
   archivo ya solo guarda una cosa: el token de la sesion, para
   que recargar la pagina no cierre la sesion.

   (La "base de datos" en localStorage de la etapa 2 sigue
   existiendo, pero solo para las pruebas: src/pruebas/reglas/)

   Como localStorage solo guarda texto, cada lectura hace
   JSON.parse y cada escritura JSON.stringify.

   Los try/catch existen porque localStorage lanza excepcion
   en dos casos reales: cuando el navegador esta en modo
   privado con el almacenamiento bloqueado, y cuando se llena
   la cuota. Si eso pasa, preferimos que la pagina siga
   funcionando en vez de romperse.
   ========================================================= */

export const CLAVE_SESION = 'me_sesion'

export function leer(clave, porDefecto = null) {
  try {
    const texto = localStorage.getItem(clave)
    return texto ? JSON.parse(texto) : porDefecto
  } catch (error) {
    console.warn('No se pudo leer', clave, error)
    return porDefecto
  }
}

export function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
    return true
  } catch (error) {
    console.warn('No se pudo guardar', clave, error)
    return false
  }
}

export function borrar(clave) {
  try {
    localStorage.removeItem(clave)
  } catch (error) {
    console.warn('No se pudo borrar', clave, error)
  }
}
