import { cleanup, fireEvent, screen } from '@testing-library/react'

import AdminMovimientos from './AdminMovimientos.jsx'
import { ELROND, PRODUCTOS, conSesion, porId, simularApi, sinSesion } from '../../pruebas/apiFalsa.js'
import { dibujar, esperarQue } from '../../pruebas/dibujar.js'

/* Pruebas de AdminMovimientos.jsx — Jose, tarea #42.
   El historial y la reposicion de stock. Los filtros viajan
   al backend como parametros. */

const MOVIMIENTOS = [
  { movimientoId: 1, productoId: 6, productoNombre: 'Lembas', fechaMovimiento: '2026-11-10T15:30:00Z', tipoMovimiento: 'SALIDA', cantidad: 3, ventaId: 1001, observacion: 'Salida por venta' },
  { movimientoId: 2, productoId: 6, productoNombre: 'Lembas', fechaMovimiento: '2026-11-10T16:00:00Z', tipoMovimiento: 'ENTRADA', cantidad: 3, ventaId: 1001, observacion: 'Devolución por anulación de venta' },
]

const rutas = (extra = {}) => ({ 'GET /productos': PRODUCTOS, 'GET /movimientos': MOVIMIENTOS, ...extra })
const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta, { exact: false }), { target: { value: valor } })

describe('AdminMovimientos', () => {
  beforeEach(() => conSesion(ELROND))
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('muestra el historial con el nombre del objeto y el motivo', async () => {
    simularApi(rutas())
    dibujar(<AdminMovimientos />)

    expect(await screen.findByText('Devolución por anulación de venta')).toBeTruthy()
    expect(screen.getAllByText('Lembas', { selector: 'td' }).length).toBe(2)
  })

  it('filtrar por tipo se le pide al backend', async () => {
    const api = simularApi(rutas())
    dibujar(<AdminMovimientos />)
    await screen.findByText('Salida por venta')

    fireEvent.click(screen.getByRole('button', { name: 'SALIDA' }))

    await esperarQue(() => api.consultas('GET /movimientos').length === 2)
    expect(api.consultas('GET /movimientos')[1].get('tipo')).toBe('SALIDA')
  })

  it('reponer manda la cantidad y avisa el stock nuevo', async () => {
    const api = simularApi(rutas({ 'POST /productos/4/reposicion': { ...porId(4), stock: 8 } }))
    dibujar(<AdminMovimientos />)
    await screen.findByText('Salida por venta')

    escribir('Reponer objeto', '4')
    escribir('Unidades', '5')
    fireEvent.click(screen.getByRole('button', { name: 'Reponer' }))

    expect(await screen.findByText('Cota de Mithril quedó con 8 unidades.')).toBeTruthy()
    expect(api.llamadas('POST /productos/4/reposicion')).toEqual([{ cantidad: 5 }])
  })

  it('no repone cero unidades', async () => {
    const api = simularApi(rutas())
    dibujar(<AdminMovimientos />)
    await screen.findByText('Salida por venta')

    escribir('Reponer objeto', '4')
    escribir('Unidades', '0')
    fireEvent.click(screen.getByRole('button', { name: 'Reponer' }))

    expect(screen.getByText('La cantidad debe ser mayor que cero.')).toBeTruthy()
    expect(api.llamadas('POST /productos/4/reposicion').length).toBe(0)
  })
})
