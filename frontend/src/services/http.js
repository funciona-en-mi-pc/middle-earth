/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   http.js — La unica puerta hacia el backend
   ---------------------------------------------------------
   Todos los services pasan por aqui. Este archivo es el unico
   que conoce `fetch`, la direccion de la API y el token: si
   manana cambia cualquiera de los tres, se cambia en un lugar.

   LA DIRECCION ES RELATIVA: /api/v1
   El navegador la pide al mismo servidor que entrego la
   pagina, y ese servidor se la pasa al backend:
     en desarrollo ... el proxy de Vite (vite.config.js)
     en Docker ....... Nginx (frontend/nginx.conf)
   Como para el navegador todo viene del mismo origen, no hace
   falta configurar CORS.

   EL TOKEN VIAJA EN CADA PETICION
   El backend no recuerda quien entro (es "stateless"). Cada
   peticion lleva la cabecera
       Authorization: Bearer <token>
   y con eso el servidor sabe quien es y que rol tiene.

   DOS FORMAS DE RESPONDER, SEGUN QUIEN LLAMA
     pedir() ....... nunca lanza: devuelve { ok, datos } o
                     { ok: false, error }. Para las acciones
                     (comprar, guardar), donde la pagina quiere
                     mostrar el mensaje.
     consultar() ... devuelve el dato directo, y si falla LANZA.
                     Para las lecturas: el hook useCarga atrapa
                     el error y la pagina muestra el aviso.
   ========================================================= */

import { CLAVE_SESION, borrar, leer } from './storage.js'

const BASE = '/api/v1'

/* Las paginas escuchan este evento para cerrar la sesion en
   pantalla cuando el servidor dice que el token ya no sirve. */
export const EVENTO_SESION_VENCIDA = 'sesion-vencida'

export async function pedir(ruta, { metodo = 'GET', cuerpo } = {}) {
  const sesion = leer(CLAVE_SESION)
  const cabeceras = {}

  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json'
  if (sesion?.token) cabeceras.Authorization = `Bearer ${sesion.token}`

  let respuesta
  try {
    respuesta = await fetch(BASE + ruta, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    /* fetch solo lanza cuando no hubo respuesta: el servidor
       esta caido o no hay red. */
    return { ok: false, estado: 0, error: 'No se pudo conectar con el servidor.' }
  }

  /* 204 = salio bien y no hay nada que devolver */
  const datos = respuesta.status === 204 ? null : await respuesta.json().catch(() => null)

  if (!respuesta.ok) {
    /* 401 con sesion guardada: el token vencio o la cuenta fue
       dada de baja. Se borra y se avisa a la aplicacion. */
    if (respuesta.status === 401 && sesion) {
      borrar(CLAVE_SESION)
      window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA))
    }

    return {
      ok: false,
      estado: respuesta.status,
      error: datos?.mensaje ?? 'El servidor no pudo responder.',
    }
  }

  return { ok: true, datos }
}

export async function consultar(ruta) {
  const respuesta = await pedir(ruta)
  if (!respuesta.ok) throw new Error(respuesta.error)
  return respuesta.datos
}

/* Como consultar(), pero un "no existe" (404) o un id mal
   escrito (400) devuelven null en vez de lanzar: la pagina
   muestra "no encontrado", que no es un error del sistema. */
export async function consultarUno(ruta) {
  const respuesta = await pedir(ruta)
  if (respuesta.ok) return respuesta.datos
  if (respuesta.estado === 404 || respuesta.estado === 400) return null
  throw new Error(respuesta.error)
}

/* Arma "?categoriaId=1&soloActivos=true" a partir de un objeto,
   saltandose lo que venga vacio. */
export function conFiltros(ruta, filtros = {}) {
  const parametros = new URLSearchParams()

  Object.entries(filtros).forEach(([nombre, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '' && valor !== false) {
      parametros.set(nombre, valor)
    }
  })

  const texto = parametros.toString()
  return texto ? `${ruta}?${texto}` : ruta
}
