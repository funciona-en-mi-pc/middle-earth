/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   mercaderService.js — El personal de la tienda
   ---------------------------------------------------------
   DUENO: Javier

   Quien atiende la tienda. Todo este service es solo para el
   ADMINISTRADOR (MercaderController.java).

   LOS DOS CARGOS, Y QUE PUEDE CADA UNO (Anexo 1, etapa 3)
     ADMINISTRADOR ... acceso total al panel
     VENDEDOR ........ solo ve productos y pedidos
   El cargo HERRERO de la etapa 2 desaparecio: el Anexo define
   solo tres roles (el tercero es el CLIENTE, el jugador).

   El backend nunca deja el reino sin un ADMINISTRADOR activo.
   ========================================================= */

import { consultar, pedir } from './http.js'

export const CARGOS = ['ADMINISTRADOR', 'VENDEDOR']

export function listarMercaderes() {
  return consultar('/mercaderes')
}

export async function crearMercader({ nombre, email, cargo, password }) {
  const respuesta = await pedir('/mercaderes', {
    metodo: 'POST',
    cuerpo: { nombre, email, cargo, password },
  })
  return respuesta.ok ? { ok: true, mercader: respuesta.datos } : { ok: false, error: respuesta.error }
}

/* Dejar la contrasena vacia significa "no la cambies". */
export async function actualizarMercader(id, cambios = {}) {
  const { nombre, email, cargo, estado, password } = cambios

  const respuesta = await pedir(`/mercaderes/${id}`, {
    metodo: 'PUT',
    cuerpo: { nombre, email, cargo, estado, password },
  })
  return respuesta.ok ? { ok: true, mercader: respuesta.datos } : { ok: false, error: respuesta.error }
}

/* REGLA 9: un mercader que atendio ventas NO se borra. */
export async function eliminarMercader(id) {
  const respuesta = await pedir(`/mercaderes/${id}`, { metodo: 'DELETE' })
  return respuesta.ok ? { ok: true } : { ok: false, error: respuesta.error }
}

export function inactivarMercader(id) {
  return actualizarMercader(id, { estado: 'INACTIVO' })
}
