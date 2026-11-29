import { cleanup, fireEvent, screen } from '@testing-library/react'

import DetalleProducto from './DetalleProducto.jsx'
import { ARAGORN, ELROND, FRODO, conSesion, error, porId, simularApi, sinSesion, venta } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* =========================================================
   Pruebas de DetalleProducto.jsx — Jose, tarea #21
   ---------------------------------------------------------
   La pagina AVISA antes de pulsar (sin sesion, sin nivel, sin
   stock), pero quien decide es el backend: si responde con un
   error, la pagina muestra ese mensaje tal cual.
   ========================================================= */

const ver = (id) => dibujar(<DetalleProducto />, { ruta: `/productos/${id}`, patron: '/productos/:id' })

describe('DetalleProducto', () => {
  beforeEach(() => sinSesion())
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('pide el producto del id de la URL y muestra sus datos', async () => {
    simularApi({ 'GET /productos/4': porId(4) })
    ver(4)

    expect(await screen.findByRole('heading', { name: 'Cota de Mithril' })).toBeTruthy()
    expect(screen.getByText('5.000 oro')).toBeTruthy()
    expect(screen.getByText('Armaduras', { selector: 'p' })).toBeTruthy()
  })

  it('si el producto no existe, lo dice', async () => {
    simularApi({ 'GET /productos/999': error(404, 'Producto inexistente.') })
    ver(999)
    expect(await screen.findByText('Objeto no encontrado')).toBeTruthy()
  })

  it('sin sesión invita a entrar y no deja comprar', async () => {
    simularApi({ 'GET /productos/6': porId(6) })
    ver(6)

    expect(await screen.findByText('inicia sesión')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' }).disabled).toBe(true)
  })

  it('un mercader no compra', async () => {
    conSesion(ELROND)
    simularApi({ 'GET /productos/6': porId(6) })
    ver(6)
    expect(await screen.findByText('Los mercaderes no compran en la tienda, solo atienden.')).toBeTruthy()
  })

  /* Regla 3, avisada antes de pulsar */
  it('a Frodo (nivel 5) le avisa que el Bastón pide nivel 40', async () => {
    conSesion(FRODO)
    simularApi({ 'GET /productos/8': porId(8) })
    ver(8)

    expect(await screen.findByText(/Nivel insuficiente. Tu nivel es 5/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' }).disabled).toBe(true)
  })

  it('un objeto agotado no se puede agregar', async () => {
    conSesion(ARAGORN)
    simularApi({ 'GET /productos/4': { ...porId(4), stock: 0 } })
    ver(4)

    expect(await screen.findByText('No quedan unidades de este objeto.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' }).disabled).toBe(true)
  })

  /* Evento + estado: el select elige la cantidad que se manda */
  it('agregar manda el producto y la cantidad elegida, y avisa', async () => {
    conSesion(ARAGORN)
    const api = simularApi({
      'GET /productos/6': porId(6),
      'POST /carrito/productos': venta(1001, 'ABIERTA', [[6, 3]]),
    })
    ver(6)

    fireEvent.change(await screen.findByLabelText('Cantidad'), { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }))

    expect(await screen.findByText('Lembas agregado al carrito.')).toBeTruthy()
    expect(api.llamadas('POST /carrito/productos')).toEqual([{ productoId: 6, cantidad: 3 }])
  })

  it('después de agregar vuelve a pedir el producto: el stock es el del servidor', async () => {
    conSesion(ARAGORN)
    let stock = 40
    simularApi({
      'GET /productos/6': () => ({ ...porId(6), stock }),
      'POST /carrito/productos': () => { stock = 39; return venta(1001, 'ABIERTA', [[6, 1]]) },
    })
    ver(6)

    fireEvent.click(await screen.findByRole('button', { name: 'Agregar al carrito' }))

    expect(await screen.findByText('39')).toBeTruthy()
  })

  /* Lo que manda es el backend: su mensaje llega a la pantalla */
  it('si el backend rechaza la compra, muestra su mensaje', async () => {
    conSesion(ARAGORN)
    simularApi({
      'GET /productos/4': porId(4),
      'POST /carrito/productos': error(409, 'Stock insuficiente. Disponible: 3'),
    })
    ver(4)

    fireEvent.click(await screen.findByRole('button', { name: 'Agregar al carrito' }))

    expect(await screen.findByText('Stock insuficiente. Disponible: 3')).toBeTruthy()
  })
})
