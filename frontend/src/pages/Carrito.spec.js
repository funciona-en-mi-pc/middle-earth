import { cleanup, fireEvent, screen } from '@testing-library/react'

import Carrito from './Carrito.jsx'
import { ARAGORN, ELROND, SIN_CONTENIDO, conSesion, error, simularApi, sinSesion, venta } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* =========================================================
   Pruebas de Carrito.jsx — Jose, tarea #33
   ---------------------------------------------------------
   El carrito ES la venta ABIERTA del jugador. El backend la
   devuelve con sus lineas y su total ya calculados; vaciar es
   anularla (DELETE /carrito).
   ========================================================= */

/* La compra 10.1 del SQL: 3 Lembas y 1 Capa = 1050 oro */
const LLENO = venta(1001, 'ABIERTA', [[6, 3], [5, 1]])

const ver = () => dibujar(<Carrito />, { ruta: '/carrito', destinos: { '/checkout': 'Estoy en el checkout' } })

describe('Carrito', () => {
  beforeEach(() => conSesion(ARAGORN))
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('avisa cuando está vacío (el backend responde 204)', async () => {
    simularApi({ 'GET /carrito': SIN_CONTENIDO })
    ver()

    expect(await screen.findByText('Tu carrito está vacío.')).toBeTruthy()
    expect(screen.getByText('Ir al mercado').getAttribute('href')).toBe('/catalogo')
  })

  it('lista los objetos con su precio y subtotal', async () => {
    simularApi({ 'GET /carrito': LLENO })
    ver()

    expect(await screen.findByText('Lembas')).toBeTruthy()
    expect(screen.getByText('Capa Élfica')).toBeTruthy()
    expect(screen.getByText('150 oro')).toBeTruthy()           // 3 x 50
  })

  /* Prueba 10.1 del SQL: 3 x 50 + 1 x 900 = 1050 */
  it('muestra el total y la cantidad que calculo el backend', async () => {
    simularApi({ 'GET /carrito': LLENO })
    ver()

    expect(await screen.findByText('1.050 oro')).toBeTruthy()
    expect(screen.getByText('4 objetos')).toBeTruthy()
  })

  it('"Ir a pagar" lleva al checkout', async () => {
    simularApi({ 'GET /carrito': LLENO })
    ver()

    fireEvent.click(await screen.findByText('Ir a pagar'))

    expect(screen.getByText('Estoy en el checkout')).toBeTruthy()
  })

  /* Regla 7: vaciar es anular la venta */
  it('vaciar pide al backend anular la venta y queda vacío', async () => {
    let carrito = LLENO
    const api = simularApi({
      'GET /carrito': () => carrito,
      'DELETE /carrito': () => { carrito = SIN_CONTENIDO; return SIN_CONTENIDO },
    })
    ver()

    fireEvent.click(await screen.findByRole('button', { name: 'Vaciar carrito' }))

    expect(await screen.findByText('Carrito vaciado. El stock volvió al mercado.')).toBeTruthy()
    expect(await screen.findByText('Tu carrito está vacío.')).toBeTruthy()
    expect(api.llamadas('DELETE /carrito').length).toBe(1)
  })

  it('si no se pudo vaciar, muestra el motivo', async () => {
    simularApi({ 'GET /carrito': LLENO, 'DELETE /carrito': error(409, 'La venta ya se encuentra anulada.') })
    ver()

    fireEvent.click(await screen.findByRole('button', { name: 'Vaciar carrito' }))

    expect(await screen.findByText('La venta ya se encuentra anulada.')).toBeTruthy()
  })

  /* En el SQL, VENTA.jugador_id es NOT NULL: los mercaderes no compran */
  it('a un mercader le pide entrar como jugador, sin pedir nada al backend', () => {
    conSesion(ELROND)
    const api = simularApi()
    ver()

    expect(screen.getByText('inicia sesión').getAttribute('href')).toBe('/login?motivo=compra')
    expect(api.llamadas('GET /carrito').length).toBe(0)
  })
})
