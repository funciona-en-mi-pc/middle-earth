import { act, cleanup, screen } from '@testing-library/react'

import Navbar from './Navbar.jsx'
import { ARAGORN, ELROND, SIN_CONTENIDO, conSesion, simularApi, sinSesion, venta } from '../pruebas/apiFalsa.js'
import { dibujar, esperarQue } from '../pruebas/dibujar.js'

/* Pruebas de Navbar.jsx — Javier.
   La parte derecha cambia segun quien entro, y el contador del
   carrito se pide al backend y se actualiza con el evento
   carrito-cambio que lanza ventaService. */

const contador = () => document.querySelector('.cart-count')?.textContent

describe('Navbar', () => {
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('sin sesión ofrece entrar y crear cuenta, sin pedir el carrito', () => {
    const api = simularApi()
    dibujar(<Navbar />)

    expect(screen.getByText('Iniciar sesión')).toBeTruthy()
    expect(screen.getByText('Crear cuenta')).toBeTruthy()
    expect(contador()).toBe('0')
    expect(api.llamadas('GET /carrito').length).toBe(0)
  })

  it('un jugador ve su nombre, su nivel y lo que lleva en el carrito', async () => {
    conSesion(ARAGORN)
    simularApi({ 'GET /carrito': venta(1001, 'ABIERTA', [[6, 3], [5, 1]]) })
    dibujar(<Navbar />)

    expect(screen.getByText('Nivel 25')).toBeTruthy()
    await esperarQue(() => contador() === '4')
  })

  it('el contador se vuelve a pedir cuando se agrega algo al carrito', async () => {
    conSesion(ARAGORN)
    let carrito = SIN_CONTENIDO
    simularApi({ 'GET /carrito': () => carrito })
    dibujar(<Navbar />)
    await esperarQue(() => contador() === '0')

    carrito = venta(1001, 'ABIERTA', [[6, 2]])
    act(() => window.dispatchEvent(new Event('carrito-cambio')))

    await esperarQue(() => contador() === '2')
  })

  it('un mercader no ve el carrito: los mercaderes no compran', () => {
    conSesion(ELROND)
    simularApi()
    dibujar(<Navbar />)

    expect(screen.getByText('ADMINISTRADOR')).toBeTruthy()
    expect(document.querySelector('.btn-carrito')).toBeNull()
  })
})
