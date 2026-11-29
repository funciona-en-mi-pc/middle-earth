/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   productoService.js — El catalogo
   ---------------------------------------------------------
   DUENO: Jose

   Las mismas funciones de la etapa 2, pero ahora le preguntan
   a la API (ProductoController.java) en vez de a localStorage.
   Por eso todas devuelven una PROMESA: hay que esperarlas con
   await, o usarlas dentro del hook useCarga.

   LAS QUE PUEDEN FALLAR devuelven lo de siempre:
     { ok: true,  producto }
     { ok: false, error: 'mensaje listo para mostrar' }
   El mensaje lo escribe el backend.

   Cada producto llega con `categoriaNombre` incluido: ya no
   hace falta buscar el nombre de la categoria aparte.
   ========================================================= */

import { conFiltros, consultar, consultarUno, pedir } from './http.js'

/* Nivel de stock critico. El SQL lo usa en el cursor
   c_stock_bajo para listar lo que hay que reponer. */
export const STOCK_CRITICO = 5


/* =========================================================
   CONSULTAS
   ========================================================= */

export function listarCategorias() {
  return consultar('/categorias')
}

/* El catalogo, con filtros opcionales:
     listarProductos()                      todo
     listarProductos({ categoriaId: 1 })    solo armas
     listarProductos({ soloActivos: true }) sin los dados de baja
     listarProductos({ nivelMaximo: 5 })    lo que puede usar Frodo
   Quien no es mercader recibe SIEMPRE solo los activos: eso
   lo decide el backend, no este parametro (regla 2). */
export function listarProductos({ categoriaId, soloActivos = false, nivelMaximo } = {}) {
  return consultar(conFiltros('/productos', { categoriaId, soloActivos, nivelMaximo }))
}

/* Devuelve el producto o null si no existe. */
export function obtenerProducto(id) {
  return consultarUno(`/productos/${encodeURIComponent(id)}`)
}

/* Los primeros n productos activos, para la portada. */
export async function productosDestacados(n = 4) {
  const productos = await listarProductos({ soloActivos: true })
  return productos.slice(0, n)
}

/* Un producto esta agotado cuando su stock llega a cero. */
export function estaAgotado(producto) {
  return !producto || producto.stock <= 0
}

/* Las ilustraciones viven en public/img/productos/ y se
   llaman como el id del producto: 1.jpg, 2.jpg... */
export function rutaImagen(producto) {
  return producto?.imagen ? `/img/productos/${producto.imagen}` : ''
}

/* La tabla CATEGORIA no tiene imagen: va por convencion en
   public/img/categorias/{categoriaId}.jpg */
export function imagenCategoria(categoria) {
  return categoria?.categoriaId ? `/img/categorias/${categoria.categoriaId}.jpg` : ''
}


/* =========================================================
   ALTA, EDICION Y BAJA — solo el ADMINISTRADOR
   El backend vuelve a comprobar el rol: esconder el boton en
   la pagina es comodidad, no seguridad.
   ========================================================= */

/* Nace con stock 0: el stock entra por reposicion. */
export async function crearProducto({ nombre, categoriaId, precio, nivelRequerido }) {
  const respuesta = await pedir('/productos', {
    metodo: 'POST',
    cuerpo: aNumeros({ nombre, categoriaId, precio, nivelRequerido }),
  })
  return respuesta.ok ? { ok: true, producto: respuesta.datos } : { ok: false, error: respuesta.error }
}

/* Cambia nombre, categoria, precio, nivel y estado. NUNCA el
   stock: aunque se mande, el backend no lo recibe.
   REGLA 10: el cambio de precio o de estado queda auditado, y
   de eso se encarga el servidor. */
export async function actualizarProducto(id, cambios = {}) {
  const { nombre, categoriaId, precio, nivelRequerido, estado } = cambios

  const respuesta = await pedir(`/productos/${id}`, {
    metodo: 'PUT',
    cuerpo: aNumeros({ nombre, categoriaId, precio, nivelRequerido, estado }),
  })
  return respuesta.ok ? { ok: true, producto: respuesta.datos } : { ok: false, error: respuesta.error }
}

/* REGLA 9: con ventas o movimientos no se borra; el backend
   responde con el mensaje que dice que hacer. */
export async function eliminarProducto(id) {
  const respuesta = await pedir(`/productos/${id}`, { metodo: 'DELETE' })
  return respuesta.ok ? { ok: true } : { ok: false, error: respuesta.error }
}

/* La alternativa a borrar. Pasa por actualizarProducto para
   que el cambio de estado quede auditado. */
export function inactivarProducto(id) {
  return actualizarProducto(id, { estado: 'INACTIVO' })
}

/* Los formularios entregan texto ("1500"); la API espera
   numeros. Lo que no es un numero valido se manda tal cual y
   el backend lo rechaza con su mensaje. */
function aNumeros(datos) {
  const salida = { ...datos }

  ;['categoriaId', 'precio', 'nivelRequerido'].forEach((campo) => {
    if (salida[campo] !== undefined && salida[campo] !== '' && !Number.isNaN(Number(salida[campo]))) {
      salida[campo] = Number(salida[campo])
    }
  })

  return salida
}
