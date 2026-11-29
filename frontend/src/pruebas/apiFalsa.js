/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   apiFalsa.js — Un backend de mentira para las pruebas
   ---------------------------------------------------------
   DUENO: Javier

   POR QUE HACE FALTA
   Desde la etapa 3 las paginas le piden los datos al backend
   con fetch. Las pruebas de Jasmine y Karma corren en Chrome
   SIN el backend encendido, asi que alguien tiene que
   contestar en su lugar.

   COMO FUNCIONA
   spyOn(window, 'fetch') reemplaza a fetch por un espia. Cada
   prueba dice que responde cada ruta:

     const api = simularApi({
       'GET /productos': PRODUCTOS,
       'POST /carrito/productos': (cuerpo) => venta(...),
       'POST /auth/login': error(401, 'Correo o contrasena incorrectos.'),
     })

   Y despues puede preguntar que se pidio:

     api.llamadas('POST /carrito/productos')   // los cuerpos enviados

   La clave es "METODO /ruta", sin /api/v1 y sin el ?filtro.
   Una ruta que la prueba no simulo responde 404: asi una
   peticion inesperada se nota.

   ESTO PRUEBA EL FRONTEND, NO EL BACKEND
   Las reglas de negocio (stock, nivel, roles) se prueban en el
   backend con JUnit. Aqui se prueba que cada pagina pide lo
   correcto y muestra bien lo que le contestan, incluidos los
   errores.
   ========================================================= */

/* ---------- Los datos de siempre (database/02_datos.sql) ---------- */

export const CATEGORIAS = [
  { categoriaId: 1, nombre: 'Armas' },
  { categoriaId: 2, nombre: 'Armaduras' },
  { categoriaId: 3, nombre: 'Pociones' },
  { categoriaId: 4, nombre: 'Accesorios' },
]

export const RAZAS = [
  { razaId: 1, nombre: 'Hobbit' },
  { razaId: 2, nombre: 'Elfo' },
  { razaId: 3, nombre: 'Enano' },
  { razaId: 4, nombre: 'Humano' },
  { razaId: 5, nombre: 'Mago' },
]

function producto(productoId, categoriaId, nombre, precio, stock, nivelRequerido) {
  const categoriaNombre = CATEGORIAS.find((c) => c.categoriaId === categoriaId).nombre
  return {
    productoId, categoriaId, categoriaNombre, nombre, precio, stock, nivelRequerido,
    estado: 'ACTIVO', imagen: `${productoId}.jpg`,
  }
}

export const PRODUCTOS = [
  producto(1, 1, 'Espada Dardo', 1500, 5, 5),
  producto(2, 1, 'Arco de los Galadhrim', 2200, 8, 20),
  producto(3, 1, 'Hacha Enana', 1800, 10, 15),
  producto(4, 2, 'Cota de Mithril', 5000, 3, 15),
  producto(5, 2, 'Capa Élfica', 900, 12, 10),
  producto(6, 3, 'Lembas', 50, 40, 1),
  producto(7, 3, 'Miruvor', 120, 25, 1),
  producto(8, 4, 'Bastón de Mago', 3500, 4, 40),
]

export const porId = (id) => PRODUCTOS.find((p) => p.productoId === id)

/* ---------- Quien tiene la sesion ---------- */

export const FRODO = {
  id: 1, nombre: 'Frodo Bolsón', email: 'frodo@comarca.me', tipo: 'JUGADOR',
  cargo: null, nivel: 5, razaId: 1, razaNombre: 'Hobbit',
}
export const ARAGORN = {
  id: 4, nombre: 'Aragorn', email: 'aragorn@gondor.me', tipo: 'JUGADOR',
  cargo: null, nivel: 25, razaId: 4, razaNombre: 'Humano',
}
export const ELROND = {
  id: 8, nombre: 'Elrond', email: 'elrond@rivendel.me', tipo: 'MERCADER',
  cargo: 'ADMINISTRADOR', nivel: null, razaId: null, razaNombre: null,
}
export const CEBADILLA = {
  id: 7, nombre: 'Cebadilla Mantecona', email: 'cebadilla@pony.me', tipo: 'MERCADER',
  cargo: 'VENDEDOR', nivel: null, razaId: null, razaNombre: null,
}

const CLAVE_SESION = 'me_sesion'

/* Deja guardada una sesion, como si el usuario ya hubiera
   entrado y despues recargado la pagina. */
export function conSesion(usuario) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify({ token: 'token-de-prueba', usuario }))
}

export function sinSesion() {
  localStorage.removeItem(CLAVE_SESION)
}

/* ---------- Ventas ---------- */

/* Arma una venta como la devuelve la API.
   lineas: [[productoId, cantidad], ...] */
export function venta(ventaId, estado, lineas, jugador = ARAGORN) {
  const detalles = lineas.map(([productoId, cantidad], i) => {
    const p = porId(productoId)
    return {
      detalleId: ventaId * 10 + i, productoId, productoNombre: p.nombre,
      cantidad, precioUnitario: p.precio, subtotal: cantidad * p.precio,
    }
  })
  return {
    ventaId, jugadorId: jugador.id, jugadorNombre: jugador.nombre,
    mercaderId: 7, mercaderNombre: 'Cebadilla Mantecona',
    fechaVenta: '2026-11-10T15:30:00Z', estado,
    total: detalles.reduce((s, d) => s + d.subtotal, 0),
    cantidadProductos: detalles.reduce((s, d) => s + d.cantidad, 0),
    detalles,
  }
}

/* ---------- El simulador ---------- */

/* Una respuesta de error, con la forma de ErrorResponse.java */
export function error(estado, mensaje) {
  return { __error: true, estado, mensaje }
}

/* 204 No Content: salio bien y no hay cuerpo (carrito vacio, DELETE) */
export const SIN_CONTENIDO = { __vacio: true }

function responder(valor) {
  if (valor && valor.__vacio) return new Response(null, { status: 204 })
  if (valor && valor.__error) {
    return new Response(JSON.stringify({ estado: valor.estado, mensaje: valor.mensaje }), {
      status: valor.estado,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  return new Response(JSON.stringify(valor), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function simularApi(rutas = {}) {
  const registro = []

  /* Al recargar con sesion, AuthProvider renueva el token. Si la
     prueba no dice otra cosa, el servidor la da por buena. */
  const todas = {
    'POST /auth/renovar': () => {
      const guardada = JSON.parse(localStorage.getItem(CLAVE_SESION) ?? 'null')
      return guardada ?? error(401, 'La sesión ya no es válida.')
    },
    ...rutas,
  }

  spyOn(window, 'fetch').and.callFake(async (url, opciones = {}) => {
    const metodo = opciones.method ?? 'GET'
    const [ruta, query = ''] = String(url).replace('/api/v1', '').split('?')
    const cuerpo = opciones.body ? JSON.parse(opciones.body) : undefined
    const clave = `${metodo} ${ruta}`

    registro.push({ clave, cuerpo, consulta: new URLSearchParams(query), cabeceras: opciones.headers ?? {} })

    const definida = todas[clave]
    if (definida === undefined) return responder(error(404, `Ruta no simulada: ${clave}`))

    const valor = typeof definida === 'function' ? definida(cuerpo, new URLSearchParams(query)) : definida
    return responder(valor)
  })

  return {
    /* Los cuerpos enviados a esa ruta, en orden */
    llamadas: (clave) => registro.filter((r) => r.clave === clave).map((r) => r.cuerpo),
    /* Los parametros (?categoriaId=1) de cada llamada a esa ruta */
    consultas: (clave) => registro.filter((r) => r.clave === clave).map((r) => r.consulta),
    /* Todo lo que se pidio, para revisar cabeceras */
    todas: () => registro,
  }
}
