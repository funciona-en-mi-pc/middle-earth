import { cleanup, screen } from '@testing-library/react'

import Perfil from './Perfil.jsx'
import { CEBADILLA, ELROND, FRODO, conSesion, simularApi, sinSesion, venta } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* Pruebas de Perfil.jsx — Javier, tarea #25. */

describe('Perfil', () => {
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  describe('de un jugador', () => {
    beforeEach(() => conSesion(FRODO))

    it('muestra nombre, nivel y linaje', () => {
      simularApi({ 'GET /ventas/mias': [] })
      dibujar(<Perfil />)

      expect(screen.getByRole('heading', { name: 'Frodo Bolsón' })).toBeTruthy()
      expect(screen.getByText('Hobbit')).toBeTruthy()
      expect(screen.getByText('5')).toBeTruthy()
    })

    it('cuenta los pedidos y solo las compras CONFIRMADAS', async () => {
      simularApi({
        'GET /ventas/mias': [
          venta(1001, 'CONFIRMADA', [[6, 1]], FRODO),
          venta(1002, 'ANULADA', [[6, 1]], FRODO),
          venta(1003, 'CONFIRMADA', [[7, 1]], FRODO),
        ],
      })
      dibujar(<Perfil />)

      expect(await screen.findByText('2')).toBeTruthy()      // confirmadas
      expect(screen.getByText('3')).toBeTruthy()             // en total
    })

    it('mientras llegan los pedidos muestra una raya, no un cero falso', () => {
      simularApi({ 'GET /ventas/mias': [] })
      dibujar(<Perfil />)
      expect(screen.getAllByText('—').length).toBe(2)
    })
  })

  describe('de un mercader', () => {
    it('al ADMINISTRADOR: cargo y que puede administrar, sin pedir ventas', () => {
      conSesion(ELROND)
      const api = simularApi()
      dibujar(<Perfil />)

      expect(screen.getByText('ADMINISTRADOR')).toBeTruthy()
      expect(screen.getByText('Sí')).toBeTruthy()
      expect(api.llamadas('GET /ventas/mias').length).toBe(0)
    })

    it('al VENDEDOR: no puede administrar', () => {
      conSesion(CEBADILLA)
      simularApi()
      dibujar(<Perfil />)
      expect(screen.getByText('No')).toBeTruthy()
    })
  })
})
