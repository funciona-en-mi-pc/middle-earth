/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   ventaService.js — El carrito y los pedidos
   ---------------------------------------------------------
   DUENO: Jose

   Las reglas de la venta (nivel, stock, estados) viven ahora
   en el backend (VentaService.java). Aqui solo se le pide que
   haga las cosas y se le pasa su respuesta a la pagina.

   LA VENTA ABIERTA ES EL CARRITO
   Igual que en la etapa 2 y que en la base de datos: mientras
   la venta esta ABIERTA se le agregan productos, y al pagar
   pasa a CONFIRMADA.

   YA NO SE MANDA EL ID DEL JUGADOR
   Antes era ventaAbiertaDe(jugadorId). Ahora el servidor sabe
   quien pregunta por el token: nadie puede pedir el carrito
   de otro cambiando un numero.

   CADA VENTA LLEGA COMPLETA
     { ventaId, jugadorNombre, mercaderNombre, fechaVenta,
       estado, total, cantidadProductos,
       detalles: [{ productoId, productoNombre, cantidad,
                    precioUnitario, subtotal }] }
   El total y la cantidad vienen calculados por el servidor
   (FN_TOTAL_VENTA y FN_CANTIDAD_PRODUCTOS del SQL).
   ========================================================= */

import { conFiltros, consultar, consultarUno, pedir } from './http.js'

/* La navbar escucha este evento para actualizar el contador
   del carrito sin recargar la pagina. */
export const EVENTO_CARRITO = 'carrito-cambio'

function avisarCarrito() {
  window.dispatchEvent(new Event(EVENTO_CARRITO))
}


/* =========================================================
   EL CARRITO — el jugador con la sesion abierta
   ========================================================= */

/* La venta ABIERTA del jugador, o null si no tiene. */
export function miCarrito() {
  return consultar('/carrito')
}

/* El numero del contador del carrito en la navbar. */
export async function cantidadItemsCarrito() {
  const carrito = await miCarrito()
  return carrito ? carrito.cantidadProductos : 0
}

/* El paso con mas reglas de todo el proyecto. El backend:
     abre la venta si no habia una ............ regla 4
     revisa el nivel del jugador ............... regla 3
     revisa estado y stock, y lo descuenta ..... reglas 2 y 6
     copia el precio de hoy a la linea ......... regla 8
   Si algo no se cumple, no guarda nada y devuelve el mensaje. */
export async function agregarAlCarrito(productoId, cantidad = 1) {
  const respuesta = await pedir('/carrito/productos', {
    metodo: 'POST',
    cuerpo: { productoId: Number(productoId), cantidad: Number(cantidad) },
  })
  if (!respuesta.ok) return { ok: false, error: respuesta.error }

  avisarCarrito()
  return { ok: true, venta: respuesta.datos }
}

/* Pagar: la venta pasa de ABIERTA a CONFIRMADA.
   REGLA 5: no se confirma una venta sin productos. */
export async function confirmarCarrito() {
  const respuesta = await pedir('/carrito/confirmar', { metodo: 'POST' })
  if (!respuesta.ok) return { ok: false, error: respuesta.error }

  avisarCarrito()
  return { ok: true, venta: respuesta.datos }
}

/* Vaciar el carrito ES anular la venta abierta: el stock
   vuelve al almacen y queda una ENTRADA (regla 7). */
export async function vaciarCarrito() {
  const respuesta = await pedir('/carrito', { metodo: 'DELETE' })
  if (!respuesta.ok) return { ok: false, error: respuesta.error }

  avisarCarrito()
  return { ok: true }
}


/* =========================================================
   LOS PEDIDOS
   ========================================================= */

/* Las compras del jugador, sin contar el carrito abierto. */
export function misPedidos() {
  return consultar('/ventas/mias')
}

/* Una venta, o null. El backend responde 404 tanto si no
   existe como si es de otro jugador: asi no confirma que ese
   numero existe. */
export function obtenerVenta(ventaId) {
  return consultarUno(`/ventas/${encodeURIComponent(ventaId)}`)
}

/* Todas las ventas del reino, para el panel. ADMINISTRADOR y
   VENDEDOR. */
export function listarVentas({ estado } = {}) {
  return consultar(conFiltros('/ventas', { estado }))
}

/* Solo el ADMINISTRADOR. Devuelve el stock producto por
   producto. No se puede anular dos veces. */
export async function anularVenta(ventaId) {
  const respuesta = await pedir(`/ventas/${ventaId}/anular`, { metodo: 'POST' })
  return respuesta.ok ? { ok: true, venta: respuesta.datos } : { ok: false, error: respuesta.error }
}
