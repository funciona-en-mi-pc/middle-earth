/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   jugadorService.js — Los jugadores y sus razas
   ---------------------------------------------------------
   DUENO: Javier

   Las mismas funciones de la etapa 2, ahora contra la API
   (JugadorController.java). Las validaciones y los mensajes
   de error los pone el backend.

   EL MISMO CONTRATO EN TODAS LAS QUE PUEDEN FALLAR
     { ok: true,  jugador }
     { ok: false, error: 'mensaje listo para mostrar' }

   Cada jugador llega con `razaNombre` y `cantidadVentas` ya
   calculados: la tabla del panel no tiene que pedir nada mas.
   ========================================================= */

import { consultar, pedir } from './http.js'

export function listarRazas() {
  return consultar('/razas')
}

/* Solo el ADMINISTRADOR. */
export function listarJugadores() {
  return consultar('/jugadores')
}

/* El registro. Es publico: crea SIEMPRE un jugador de nivel 1
   y ACTIVO. El nivel y el estado solo se cambian desde el
   panel. */
export async function crearJugador({ nombre, email, razaId, password }) {
  const respuesta = await pedir('/jugadores', {
    metodo: 'POST',
    cuerpo: { nombre, email, razaId: Number(razaId), password },
  })
  return respuesta.ok ? { ok: true, jugador: respuesta.datos } : { ok: false, error: respuesta.error }
}

/* `cambios` trae solo los campos que se tocan; el resto queda
   igual. Dejar la contrasena vacia significa "no la cambies". */
export async function actualizarJugador(id, cambios = {}) {
  const { nombre, email, razaId, nivel, estado, password } = cambios

  const respuesta = await pedir(`/jugadores/${id}`, {
    metodo: 'PUT',
    cuerpo: {
      nombre,
      email,
      estado,
      password,
      razaId: razaId === undefined ? undefined : Number(razaId),
      nivel: nivel === undefined ? undefined : Number(nivel),
    },
  })
  return respuesta.ok ? { ok: true, jugador: respuesta.datos } : { ok: false, error: respuesta.error }
}

/* REGLA 9: un jugador con ventas NO se borra; el backend
   responde que hay que dejarlo INACTIVO. */
export async function eliminarJugador(id) {
  const respuesta = await pedir(`/jugadores/${id}`, { metodo: 'DELETE' })
  return respuesta.ok ? { ok: true } : { ok: false, error: respuesta.error }
}

/* La alternativa a borrar: darlo de baja. Despues de esto no
   puede iniciar sesion (regla 1). */
export function inactivarJugador(id) {
  return actualizarJugador(id, { estado: 'INACTIVO' })
}
