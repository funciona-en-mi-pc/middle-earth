import { cleanup, screen } from '@testing-library/react'

import Categorias from './Categorias.jsx'
import { CATEGORIAS, PRODUCTOS, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* Pruebas de Categorias.jsx — los cuatro gremios.
   Con dos peticiones (categorias y productos activos) arma la
   cuenta y el precio minimo de cada gremio. */

describe('Categorías', () => {
  beforeEach(() => sinSesion())
  afterEach(cleanup)

  it('muestra los cuatro gremios', async () => {
    simularApi({ 'GET /categorias': CATEGORIAS, 'GET /productos': PRODUCTOS })
    dibujar(<Categorias />)

    expect(await screen.findByText('Armas')).toBeTruthy()
    expect(screen.getByText('Armaduras')).toBeTruthy()
    expect(screen.getByText('Pociones')).toBeTruthy()
    expect(screen.getByText('Accesorios')).toBeTruthy()
  })

  it('cuenta los objetos de cada gremio y su precio más bajo', async () => {
    simularApi({ 'GET /categorias': CATEGORIAS, 'GET /productos': PRODUCTOS })
    dibujar(<Categorias />)

    expect(await screen.findByText('3 objetos')).toBeTruthy()       // armas
    expect(screen.getByText('Desde 1.500 oro')).toBeTruthy()        // Espada Dardo
    expect(screen.getByText('1 objeto')).toBeTruthy()                // el Baston, en singular
  })

  it('un gremio sin objetos activos dice "Sin existencias"', async () => {
    simularApi({ 'GET /categorias': CATEGORIAS, 'GET /productos': PRODUCTOS.filter((p) => p.categoriaId !== 4) })
    dibujar(<Categorias />)
    expect(await screen.findByText('Sin existencias')).toBeTruthy()
  })

  it('cada gremio enlaza al catálogo ya filtrado', async () => {
    simularApi({ 'GET /categorias': CATEGORIAS, 'GET /productos': PRODUCTOS })
    dibujar(<Categorias />)

    const pociones = (await screen.findByText('Pociones')).closest('a')
    expect(pociones.getAttribute('href')).toBe('/catalogo?categoria=3')
  })

  it('pide al backend una sola vez el catálogo, no una por gremio', async () => {
    const api = simularApi({ 'GET /categorias': CATEGORIAS, 'GET /productos': PRODUCTOS })
    dibujar(<Categorias />)
    await screen.findByText('3 objetos')

    expect(api.consultas('GET /productos').length).toBe(1)
  })
})
