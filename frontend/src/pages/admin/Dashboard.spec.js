import { cleanup, screen } from '@testing-library/react'

import Dashboard from './Dashboard.jsx'
import { CEBADILLA, ELROND, PRODUCTOS, conSesion, simularApi, sinSesion, venta } from '../../pruebas/apiFalsa.js'
import { dibujar } from '../../pruebas/dibujar.js'

/* Pruebas de Dashboard.jsx — Jose, tarea #31.
   Tres peticiones a la vez; el VENDEDOR no pide movimientos
   (el backend le responderia 403) ni ve esa seccion. */

const MOVIMIENTOS = [
  { movimientoId: 1, productoId: 6, productoNombre: 'Lembas', fechaMovimiento: '2026-11-10T15:30:00Z', tipoMovimiento: 'SALIDA', cantidad: 3, ventaId: 1001, observacion: 'Salida por venta' },
]

const rutas = () => ({
  'GET /productos': PRODUCTOS,
  'GET /ventas': [venta(1001, 'CONFIRMADA', [[6, 3], [5, 1]]), venta(1002, 'ANULADA', [[1, 1]])],
  'GET /movimientos': MOVIMIENTOS,
})

describe('Dashboard', () => {
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('los indicadores: objetos, confirmadas, oro facturado y anuladas', async () => {
    conSesion(ELROND)
    simularApi(rutas())
    dibujar(<Dashboard />)

    expect(await screen.findByText('Objetos en el catálogo')).toBeTruthy()
    expect(screen.getByText('8')).toBeTruthy()
    expect(screen.getByText('1.050')).toBeTruthy()
  })

  /* El cursor c_stock_bajo del SQL: 5 unidades o menos */
  it('el stock crítico lista la Cota, el Bastón y la Espada Dardo', async () => {
    conSesion(ELROND)
    simularApi(rutas())
    dibujar(<Dashboard />)

    expect(await screen.findByText('Cota de Mithril')).toBeTruthy()
    expect(screen.getByText('Bastón de Mago')).toBeTruthy()
    expect(screen.getByText('Espada Dardo')).toBeTruthy()
  })

  it('el ADMINISTRADOR ve los últimos movimientos', async () => {
    conSesion(ELROND)
    simularApi(rutas())
    dibujar(<Dashboard />)

    expect(await screen.findByText('Salida por venta')).toBeTruthy()
    expect(screen.getByText('Reponer stock')).toBeTruthy()
  })

  it('el VENDEDOR no pide movimientos ni ve esa seccion', async () => {
    conSesion(CEBADILLA)
    const api = simularApi(rutas())
    dibujar(<Dashboard />)

    expect(await screen.findByText('Objetos en el catálogo')).toBeTruthy()
    expect(screen.queryByText('Últimos movimientos')).toBeNull()
    expect(screen.queryByText('Reponer stock')).toBeNull()
    expect(api.llamadas('GET /movimientos').length).toBe(0)
  })
})
