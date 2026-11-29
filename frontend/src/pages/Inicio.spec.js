import { cleanup, screen } from '@testing-library/react'

import Inicio from './Inicio.jsx'
import { ARAGORN, CATEGORIAS, PRODUCTOS, RAZAS, conSesion, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* Pruebas de Inicio.jsx — la portada. */

describe('Inicio', () => {
  beforeEach(() => sinSesion())
  afterEach(cleanup)

  it('la portada se ve al instante, sin esperar al servidor', () => {
    simularApi({ 'GET /productos': PRODUCTOS, 'GET /categorias': CATEGORIAS })
    dibujar(<Inicio />)
    expect(screen.getByText('El mercado de los héroes')).toBeTruthy()
  })

  it('muestra los cuatro primeros objetos activos como destacados', async () => {
    simularApi({ 'GET /productos': PRODUCTOS, 'GET /categorias': CATEGORIAS })
    dibujar(<Inicio />)

    expect(await screen.findByText('Espada Dardo')).toBeTruthy()
    expect(screen.getByText('Cota de Mithril')).toBeTruthy()
    expect(screen.queryByText('Capa Élfica')).toBeNull()          // es el quinto
  })

  it('cada categoría enlaza al catálogo filtrado', async () => {
    simularApi({ 'GET /productos': PRODUCTOS, 'GET /categorias': CATEGORIAS })
    dibujar(<Inicio />)

    const armas = (await screen.findByText('Armas', { selector: '.arte-nombre' })).closest('a')
    expect(armas.getAttribute('href')).toBe('/catalogo?categoria=1')
  })

  it('al visitante le muestra las cinco razas, cada una lleva al registro con esa raza', async () => {
    simularApi({ 'GET /productos': PRODUCTOS, 'GET /categorias': CATEGORIAS, 'GET /razas': RAZAS })
    dibujar(<Inicio />)

    const enano = (await screen.findByText('Enano')).closest('a')
    expect(enano.getAttribute('href')).toBe('/registro?raza=3')
    expect(document.querySelectorAll('.razas-inicio a').length).toBe(5)
  })

  it('a quien ya tiene sesion no le ofrece crear heroe', async () => {
    conSesion(ARAGORN)
    const api = simularApi({ 'GET /productos': PRODUCTOS, 'GET /categorias': CATEGORIAS, 'GET /razas': RAZAS })
    dibujar(<Inicio />)

    await screen.findByText('Espada Dardo')
    expect(screen.queryByText('Crear mi héroe')).toBeNull()
    expect(api.llamadas('GET /razas').length).toBe(0)
  })
})

