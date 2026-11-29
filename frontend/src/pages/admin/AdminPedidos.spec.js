import { cleanup, fireEvent, screen, within } from '@testing-library/react'

import AdminPedidos from './AdminPedidos.jsx'
import { CEBADILLA, ELROND, conSesion, error, simularApi, sinSesion, venta } from '../../pruebas/apiFalsa.js'
import { dibujar, esperarQue } from '../../pruebas/dibujar.js'

/* Pruebas de AdminPedidos.jsx — Jose, tarea #41.
   El VENDEDOR ve la lista de ordenes (Anexo 1); solo el
   ADMINISTRADOR anula. */

const VENTAS = [
  venta(1001, 'CONFIRMADA', [[6, 3], [5, 1]]),     // 1050
  venta(1002, 'CONFIRMADA', [[1, 1]]),              // 1500
  venta(1003, 'ANULADA', [[8, 1]]),
  venta(1004, 'ABIERTA', [[7, 2]]),
]

describe('AdminPedidos', () => {
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('lista todas las ventas con jugador, mercader y total', async () => {
    conSesion(ELROND)
    simularApi({ 'GET /ventas': VENTAS })
    dibujar(<AdminPedidos />)

    expect(await screen.findByText('ME-1001')).toBeTruthy()
    expect(screen.getAllByText('Aragorn').length).toBe(4)
    expect(screen.getAllByText('Cebadilla Mantecona').length).toBe(4)
  })

  it('el oro facturado suma solo las CONFIRMADAS', async () => {
    conSesion(ELROND)
    simularApi({ 'GET /ventas': VENTAS })
    dibujar(<AdminPedidos />)
    expect(await screen.findByText('2.550')).toBeTruthy()          // 1050 + 1500
  })

  it('filtra por estado sin volver a pedir al backend', async () => {
    conSesion(ELROND)
    const api = simularApi({ 'GET /ventas': VENTAS })
    dibujar(<AdminPedidos />)
    await screen.findByText('ME-1001')

    fireEvent.click(screen.getByRole('button', { name: 'ANULADA' }))

    expect(screen.queryByText('ME-1001')).toBeNull()
    expect(screen.getByText('ME-1003')).toBeTruthy()
    expect(api.consultas('GET /ventas').length).toBe(1)
  })

  it('el VENDEDOR ve las ventas, pero no puede anular', async () => {
    conSesion(CEBADILLA)
    simularApi({ 'GET /ventas': VENTAS })
    dibujar(<AdminPedidos />)

    expect(await screen.findByText('ME-1001')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Anular' })).toBeNull()
  })

  /* Regla 7, desde el panel */
  it('el ADMINISTRADOR anula y la tabla se vuelve a pedir', async () => {
    conSesion(ELROND)
    let ventas = VENTAS
    const api = simularApi({
      'GET /ventas': () => ventas,
      'POST /ventas/1001/anular': () => {
        ventas = ventas.map((v) => (v.ventaId === 1001 ? { ...v, estado: 'ANULADA' } : v))
        return ventas[0]
      },
    })
    dibujar(<AdminPedidos />)
    const fila = (await screen.findByText('ME-1001')).closest('tr')

    fireEvent.click(within(fila).getByRole('button', { name: 'Anular' }))

    expect(await screen.findByText(/Venta ME-1001 anulada/)).toBeTruthy()
    await esperarQue(() => api.consultas('GET /ventas').length === 2)
  })

  it('una venta ya anulada tiene el botón desactivado', async () => {
    conSesion(ELROND)
    simularApi({ 'GET /ventas': VENTAS, 'POST /ventas/1003/anular': error(409, 'La venta ya se encuentra anulada.') })
    dibujar(<AdminPedidos />)
    const fila = (await screen.findByText('ME-1003')).closest('tr')

    expect(within(fila).getByRole('button', { name: 'Anular' }).disabled).toBe(true)
  })
})
