import { cleanup, screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'

import RutaProtegida from './RutaProtegida.jsx'
import { ARAGORN, CEBADILLA, ELROND, conSesion, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* =========================================================
   Pruebas de RutaProtegida.jsx — Javier, tarea #29
   ---------------------------------------------------------
   Es el portero de las rutas. Lo que hay que comprobar es a
   DONDE manda a cada uno, asi que se monta un mapa de rutas
   de mentira con un texto en cada destino.

   Se prueban los tres casos: sin sesion, con sesion de otro
   tipo, y mercader sin el cargo (el VENDEDOR del Anexo 1).
   ========================================================= */

function mapa({ tipo, cargo } = {}) {
  return (
    <Routes>
      <Route path="/login" element={<p>Me mandaron al login</p>} />
      <Route element={<RutaProtegida tipo={tipo} cargo={cargo} />}>
        <Route path="/secreta" element={<p>Entre a la página secreta</p>} />
      </Route>
    </Routes>
  )
}

const entre = () => screen.queryByText('Entre a la página secreta') !== null

describe('RutaProtegida', () => {
  beforeEach(() => {
    sinSesion()
    simularApi()
  })

  afterEach(() => {
    cleanup()
    sinSesion()
  })

  describe('sin indicar tipo: basta con tener sesión', () => {
    it('rebota al login a quien no ha entrado, con el motivo en la URL', () => {
      dibujar(mapa(), { ruta: '/secreta' })

      expect(entre()).toBe(false)
      expect(screen.getByText('Me mandaron al login')).toBeTruthy()
      expect(screen.getByTestId('donde').textContent).toBe('ruta: /login?motivo=entra-primero')
    })

    it('deja pasar a un jugador', () => {
      conSesion(ARAGORN)
      dibujar(mapa(), { ruta: '/secreta' })
      expect(entre()).toBe(true)
    })

    it('deja pasar a un mercader', () => {
      conSesion(ELROND)
      dibujar(mapa(), { ruta: '/secreta' })
      expect(entre()).toBe(true)
    })
  })

  describe('tipo="JUGADOR": solo compran los jugadores', () => {
    it('deja pasar al jugador', () => {
      conSesion(ARAGORN)
      dibujar(mapa({ tipo: 'JUGADOR' }), { ruta: '/secreta' })
      expect(entre()).toBe(true)
    })

    it('al mercader le explica que no es su zona, sin mandarlo al login', () => {
      conSesion(ELROND)
      dibujar(mapa({ tipo: 'JUGADOR' }), { ruta: '/secreta' })

      expect(entre()).toBe(false)
      expect(screen.getByText('Esta puerta no es para ti')).toBeTruthy()
      expect(screen.getByText('Volver a el panel').getAttribute('href')).toBe('/admin')
    })
  })

  describe('tipo="MERCADER": el panel', () => {
    it('al jugador le ofrece volver a la tienda', () => {
      conSesion(ARAGORN)
      dibujar(mapa({ tipo: 'MERCADER' }), { ruta: '/secreta' })

      expect(entre()).toBe(false)
      expect(screen.getByText('Volver a la tienda').getAttribute('href')).toBe('/')
    })

    it('sin sesión, al login', () => {
      dibujar(mapa({ tipo: 'MERCADER' }), { ruta: '/secreta' })
      expect(screen.getByText('Me mandaron al login')).toBeTruthy()
    })
  })

  /* Anexo 1: el VENDEDOR solo ve productos y pedidos */
  describe('cargo="ADMINISTRADOR": lo que el vendedor no puede ver', () => {
    it('deja pasar al ADMINISTRADOR', () => {
      conSesion(ELROND)
      dibujar(mapa({ tipo: 'MERCADER', cargo: 'ADMINISTRADOR' }), { ruta: '/secreta' })
      expect(entre()).toBe(true)
    })

    it('al VENDEDOR le explica que esa sala no es para su cargo', () => {
      conSesion(CEBADILLA)
      dibujar(mapa({ tipo: 'MERCADER', cargo: 'ADMINISTRADOR' }), { ruta: '/secreta' })

      expect(entre()).toBe(false)
      expect(screen.getByText('Esta sala es del consejo')).toBeTruthy()
      expect(screen.getByText(/tu cargo es VENDEDOR/)).toBeTruthy()
      expect(screen.getByText('Volver al tablero').getAttribute('href')).toBe('/admin')
    })
  })
})
