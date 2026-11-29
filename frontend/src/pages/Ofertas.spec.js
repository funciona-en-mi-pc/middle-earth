import { cleanup, screen } from '@testing-library/react'

import Ofertas from './Ofertas.jsx'
import { FRODO, PRODUCTOS, conSesion, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* Pruebas de Ofertas.jsx. La oferta se deriva del stock
   (utils/oferta.js): con los datos del SQL quedan cuatro. */

describe('Ofertas', () => {
  beforeEach(() => sinSesion())
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('muestra solo lo que está en oferta', async () => {
    simularApi({ 'GET /productos': PRODUCTOS })
    dibujar(<Ofertas />)

    expect(await screen.findByText('Lembas')).toBeTruthy()          // stock 40: -25%
    expect(screen.getByText('Hacha Enana')).toBeTruthy()           // stock 10: -10%
    expect(screen.queryByText('Cota de Mithril')).toBeNull()       // stock 3: sin oferta
    expect(screen.getAllByText('Ver objeto').length).toBe(4)
  })

  it('ordena de mayor a menor descuento', async () => {
    simularApi({ 'GET /productos': PRODUCTOS })
    dibujar(<Ofertas />)
    await screen.findByText('Lembas')

    const descuentos = screen.getAllByText(/^-\d+%$/).map((e) => e.textContent)
    expect(descuentos).toEqual(['-25%', '-25%', '-10%', '-10%'])
  })

  it('si no hay nada en oferta, lo dice', async () => {
    simularApi({ 'GET /productos': PRODUCTOS.filter((p) => p.stock < 10) })
    dibujar(<Ofertas />)
    expect(await screen.findByText('Hoy el mercader no rebaja nada. Vuelve mañana.')).toBeTruthy()
  })

  it('a un jugador le avisa lo que no puede usar', async () => {
    conSesion(FRODO)
    simularApi({ 'GET /productos': [{ ...PRODUCTOS[2], nivelRequerido: 15 }] })
    dibujar(<Ofertas />)
    expect(await screen.findByText('Necesitas nivel 15')).toBeTruthy()
  })
})
