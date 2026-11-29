import { cleanup, screen } from '@testing-library/react'

import CompraExitosa from './CompraExitosa.jsx'
import { ARAGORN, conSesion, error, simularApi, sinSesion, venta } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* Pruebas de CompraExitosa.jsx — la boleta.
   Se lee del backend por el ventaId de la URL, asi que
   aguanta una recarga. Si la venta es de otro, el backend
   responde 404 y la pagina dice que no existe. */

const ver = (id) => dibujar(<CompraExitosa />, { ruta: `/compra-exitosa/${id}`, patron: '/compra-exitosa/:ventaId' })

describe('CompraExitosa', () => {
  beforeEach(() => conSesion(ARAGORN))
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('muestra la boleta con su número, sus líneas y el total', async () => {
    simularApi({ 'GET /ventas/1001': venta(1001, 'CONFIRMADA', [[6, 3], [5, 1]]) })
    ver(1001)

    expect(await screen.findByText('Compra realizada')).toBeTruthy()
    expect(screen.getByText('ME-1001')).toBeTruthy()
    expect(screen.getByRole('cell', { name: 'Capa Élfica' })).toBeTruthy()
    expect(screen.getByText('1.050 oro')).toBeTruthy()
  })

  it('muestra el botin: una casilla por objeto, con su cantidad', async () => {
    simularApi({ 'GET /ventas/1001': venta(1001, 'CONFIRMADA', [[6, 3], [5, 1]]) })
    ver(1001)

    const botin = await screen.findByRole('list', { name: 'Botín obtenido' })
    expect(botin.querySelectorAll('li').length).toBe(2)
    expect(botin.textContent).toContain('×3')
  })

  it('la venta de otro jugador: el backend responde 404 y no se muestra', async () => {
    simularApi({ 'GET /ventas/1002': error(404, 'Venta inexistente.') })
    ver(1002)
    expect(await screen.findByText('Esa boleta no existe.')).toBeTruthy()
  })

  it('un carrito todavía ABIERTO no es una boleta', async () => {
    simularApi({ 'GET /ventas/1001': venta(1001, 'ABIERTA', [[6, 1]]) })
    ver(1001)
    expect(await screen.findByText('Esa boleta no existe.')).toBeTruthy()
  })
})
