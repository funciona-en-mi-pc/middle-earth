import { cleanup, fireEvent, screen } from '@testing-library/react'

import Checkout from './Checkout.jsx'
import { ARAGORN, SIN_CONTENIDO, conSesion, error, simularApi, sinSesion, venta } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* =========================================================
   Pruebas de Checkout.jsx — el paso de pago (Anexo 1)
   ---------------------------------------------------------
   Dos caminos: pago correcto (POST /carrito/confirmar y la
   boleta) o pago rechazado (el Pagare de Isengard). La
   direccion se valida aqui y no viaja al backend: VENTA no
   tiene esa columna.
   ========================================================= */

const CARRITO = venta(1001, 'ABIERTA', [[6, 3], [5, 1]])

const ver = () => dibujar(<Checkout />, {
  ruta: '/checkout',
  patron: '/checkout',
  destinos: { '/compra-exitosa/:ventaId': 'Estoy en la boleta', '/compra-fallida': 'Estoy en el pago fallido' },
})

const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta, { exact: false }), { target: { value: valor } })
const pagar = () => fireEvent.click(screen.getByRole('button', { name: /^Pagar/ }))

describe('Checkout', () => {
  beforeEach(() => conSesion(ARAGORN))
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('con el carrito vacío no hay nada que pagar', async () => {
    simularApi({ 'GET /carrito': SIN_CONTENIDO })
    ver()
    expect(await screen.findByText('No tienes nada que pagar.')).toBeTruthy()
  })

  it('muestra el resumen y el botón con el total', async () => {
    simularApi({ 'GET /carrito': CARRITO })
    ver()

    expect(await screen.findByText('Lembas x3')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pagar 1.050 oro' })).toBeTruthy()
  })

  /* Estado del formulario: los datos de la sesion se rellenan solos */
  it('rellena nombre y correo con los de la sesión', async () => {
    simularApi({ 'GET /carrito': CARRITO })
    ver()
    await screen.findByText('Lembas x3')

    expect(screen.getByLabelText('Nombre', { exact: false }).value).toBe('Aragorn')
    expect(screen.getByLabelText('Correo', { exact: false }).value).toBe('aragorn@gondor.me')
  })

  /* Renderizado condicional: el error solo aparece si hay error */
  it('sin dirección no paga y no llama al backend', async () => {
    const api = simularApi({ 'GET /carrito': CARRITO, 'POST /carrito/confirmar': CARRITO })
    ver()
    await screen.findByText('Lembas x3')

    pagar()

    expect(await screen.findByText('Revisa los campos marcados antes de pagar.')).toBeTruthy()
    expect(api.llamadas('POST /carrito/confirmar').length).toBe(0)
  })

  it('pago correcto: confirma en el backend y va a la boleta', async () => {
    const api = simularApi({ 'GET /carrito': CARRITO, 'POST /carrito/confirmar': venta(1001, 'CONFIRMADA', [[6, 3]]) })
    ver()
    await screen.findByText('Lembas x3')

    escribir('Dirección', 'Bolsón Cerrado 1, Hobbiton')
    pagar()

    expect(await screen.findByText('Estoy en la boleta')).toBeTruthy()
    expect(screen.getByTestId('donde').textContent).toBe('ruta: /compra-exitosa/1001')
    expect(api.llamadas('POST /carrito/confirmar').length).toBe(1)
  })

  it('con el Pagaré de Isengard el pago se rechaza y la venta NO se confirma', async () => {
    const api = simularApi({ 'GET /carrito': CARRITO, 'POST /carrito/confirmar': CARRITO })
    ver()
    await screen.findByText('Lembas x3')

    escribir('Dirección', 'Bolsón Cerrado 1, Hobbiton')
    fireEvent.click(screen.getByLabelText(/Pagaré de Isengard/))
    pagar()

    expect(await screen.findByText('Estoy en el pago fallido')).toBeTruthy()
    expect(api.llamadas('POST /carrito/confirmar').length).toBe(0)
  })

  it('si el backend no confirma, va al pago fallido', async () => {
    simularApi({ 'GET /carrito': CARRITO, 'POST /carrito/confirmar': error(409, 'La venta no tiene productos.') })
    ver()
    await screen.findByText('Lembas x3')

    escribir('Dirección', 'Bolsón Cerrado 1, Hobbiton')
    pagar()

    expect(await screen.findByText('Estoy en el pago fallido')).toBeTruthy()
  })
})
