/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   inventarioService.js — El almacen
   ---------------------------------------------------------
   DUENO: Jose

   En la etapa 2 este archivo descontaba y devolvia el stock.
   Eso ahora lo hace el backend (InventarioService.java) dentro
   de la misma transaccion de la venta, asi que el frontend ya
   no puede mover stock por su cuenta. Aqui queda lo que el
   panel necesita: ver el historial y reponer mercaderia.
   ========================================================= */

import { conFiltros, consultar, pedir } from './http.js'

/* El historial de MOVIMIENTO_STOCK. Cada fila trae
   `productoNombre` incluido. */
export function listarMovimientos({ productoId, tipo } = {}) {
  return consultar(conFiltros('/movimientos', { productoId, tipo }))
}

/* Mercaderia nueva: sube el stock y deja una ENTRADA sin
   venta asociada. Es tambien la forma de darle stock a un
   producto recien creado, que nace en 0. */
export async function reponerStock(productoId, cantidad) {
  const respuesta = await pedir(`/productos/${productoId}/reposicion`, {
    metodo: 'POST',
    cuerpo: { cantidad: Number(cantidad) },
  })
  return respuesta.ok ? { ok: true, producto: respuesta.datos } : { ok: false, error: respuesta.error }
}
