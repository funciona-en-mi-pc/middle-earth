import { cleanup, screen } from '@testing-library/react'

import MisPedidos from './MisPedidos.jsx'
import { ARAGORN, conSesion, simularApi, sinSesion, venta } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* Pruebas de MisPedidos.jsx — Javier, tarea #26.
   GET /ventas/mias no lleva id: el backend saca al jugador
   del token. */

describe('MisPedidos', () => {
  beforeEach(() => conSesion(ARAGORN))
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('sin compras, invita al mercado', async () => {
    simularApi({ 'GET /ventas/mias': [] })
    dibujar(<MisPedidos />)
    expect(await screen.findByText('Todavía no has cerrado ningún pedido.')).toBeTruthy()
  })

  it('muestra cada pedido con su estado, total y líneas', async () => {
    simularApi({ 'GET /ventas/mias': [venta(1001, 'CONFIRMADA', [[6, 3], [5, 1]])] })
    dibujar(<MisPedidos />)

    expect(await screen.findByText('Pedido ME-1001')).toBeTruthy()
    expect(screen.getByText('CONFIRMADA')).toBeTruthy()
    expect(screen.getByText('1.050 oro')).toBeTruthy()
    expect(screen.getByText('Lembas')).toBeTruthy()
  })

  it('el más nuevo va primero', async () => {
    simularApi({ 'GET /ventas/mias': [venta(1001, 'CONFIRMADA', [[6, 1]]), venta(1002, 'ANULADA', [[7, 1]])] })
    dibujar(<MisPedidos />)
    await screen.findByText('Pedido ME-1001')

    const numeros = screen.getAllByText(/^Pedido ME-/).map((e) => e.textContent)
    expect(numeros).toEqual(['Pedido ME-1002', 'Pedido ME-1001'])
  })

  it('un pedido anulado explica que el stock volvió', async () => {
    simularApi({ 'GET /ventas/mias': [venta(1002, 'ANULADA', [[7, 1]])] })
    dibujar(<MisPedidos />)
    expect(await screen.findByText(/El oro fue devuelto y el stock repuesto/)).toBeTruthy()
  })

  it('no manda ningún id en la ruta: quien pregunta lo dice el token', async () => {
    const api = simularApi({ 'GET /ventas/mias': [] })
    dibujar(<MisPedidos />)
    await screen.findByText('Todavía no has cerrado ningún pedido.')

    expect(api.todas().some((r) => r.clave === 'GET /ventas/mias')).toBe(true)
  })
})
