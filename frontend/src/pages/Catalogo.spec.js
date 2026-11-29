import { cleanup, fireEvent, screen } from '@testing-library/react'

import Catalogo from './Catalogo.jsx'
import { CATEGORIAS, FRODO, ELROND, PRODUCTOS, conSesion, error, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { dibujar, esperarQue } from '../pruebas/dibujar.js'

/* =========================================================
   Pruebas de Catalogo.jsx — Jose, tarea #20
   ---------------------------------------------------------
   Los filtros ya no se aplican en el navegador: viajan al
   backend como parametros (?categoriaId=1&nivelMaximo=5). Por
   eso, ademas de lo que se ve, se revisa QUE se le pidio.
   ========================================================= */

/* Un backend que si filtra, como el de verdad */
function backendQueFiltra() {
  return simularApi({
    'GET /categorias': CATEGORIAS,
    'GET /productos': (_, filtros) => PRODUCTOS
      .filter((p) => !filtros.get('categoriaId') || p.categoriaId === Number(filtros.get('categoriaId')))
      .filter((p) => !filtros.get('nivelMaximo') || p.nivelRequerido <= Number(filtros.get('nivelMaximo'))),
  })
}

const ver = (ruta = '/catalogo') => dibujar(<Catalogo />, { ruta })

describe('Catálogo', () => {
  beforeEach(() => sinSesion())
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('mientras llega la respuesta, avisa que está cargando', () => {
    backendQueFiltra()
    ver()
    expect(screen.getByText('Cargando...')).toBeTruthy()
  })

  /* Renderizado de una lista (Anexo 2): una ficha por objeto */
  it('dibuja una ficha por cada objeto que devuelve el backend', async () => {
    backendQueFiltra()
    ver()

    expect(await screen.findByText('Espada Dardo')).toBeTruthy()
    expect(screen.getAllByText('Ver objeto').length).toBe(8)
  })

  /* Regla 2: la tienda siempre pide solo los activos */
  it('pide solo los objetos ACTIVOS', async () => {
    const api = backendQueFiltra()
    ver()
    await screen.findByText('Espada Dardo')

    expect(api.consultas('GET /productos')[0].get('soloActivos')).toBe('true')
  })

  it('un botón por categoría, más "Todas"', async () => {
    backendQueFiltra()
    ver()

    expect(await screen.findByRole('button', { name: 'Armas' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Todas' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Accesorios' })).toBeTruthy()
  })

  /* Evento: el clic cambia el filtro y la lista */
  it('al elegir Armas pide esa categoría y muestra solo las armas', async () => {
    const api = backendQueFiltra()
    ver()

    fireEvent.click(await screen.findByRole('button', { name: 'Armas' }))

    await esperarQue(() => screen.queryByText('Lembas') === null)
    expect(screen.getByText('Hacha Enana')).toBeTruthy()
    expect(api.consultas('GET /productos').at(-1).get('categoriaId')).toBe('1')
  })

  it('la categoría vive en la URL: /catalogo?categoria=3 abre filtrado', async () => {
    backendQueFiltra()
    ver('/catalogo?categoria=3')

    expect(await screen.findByText('Lembas')).toBeTruthy()
    expect(screen.queryByText('Espada Dardo')).toBeNull()
  })

  it('sin sesión no ofrece el filtro de nivel', async () => {
    backendQueFiltra()
    ver()
    await screen.findByText('Espada Dardo')
    expect(screen.queryByText(/Solo lo que puedo usar/)).toBeNull()
  })

  /* Regla 3: el filtro de nivel, con el nivel de la sesion */
  it('Frodo (nivel 5) puede filtrar por su nivel y ve tres objetos', async () => {
    conSesion(FRODO)
    const api = backendQueFiltra()
    ver()

    fireEvent.click(await screen.findByRole('button', { name: 'Solo lo que puedo usar (nivel 5)' }))

    await esperarQue(() => screen.getAllByText('Ver objeto').length === 3)
    expect(api.consultas('GET /productos').at(-1).get('nivelMaximo')).toBe('5')
  })

  it('a un mercader no le ofrece el filtro de nivel', async () => {
    conSesion(ELROND)
    backendQueFiltra()
    ver()
    await screen.findByText('Espada Dardo')
    expect(screen.queryByText(/Solo lo que puedo usar/)).toBeNull()
  })

  it('si nada cumple el filtro, lo dice', async () => {
    simularApi({ 'GET /categorias': CATEGORIAS, 'GET /productos': [] })
    ver()
    expect(await screen.findByText('No hay objetos que cumplan ese filtro.')).toBeTruthy()
  })

  it('si el servidor falla, muestra el motivo en vez de quedarse cargando', async () => {
    simularApi({ 'GET /categorias': CATEGORIAS, 'GET /productos': error(500, 'Error interno del servidor.') })
    ver()
    expect(await screen.findByText('Error interno del servidor.')).toBeTruthy()
  })
})
