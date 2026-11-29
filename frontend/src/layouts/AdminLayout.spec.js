import { cleanup, screen, within } from '@testing-library/react'

import AdminLayout from './AdminLayout.jsx'
import { CEBADILLA, ELROND, conSesion, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* =========================================================
   Pruebas de AdminLayout.jsx — el menu del panel
   ---------------------------------------------------------
   Anexo 1 de la evaluacion 3: el VENDEDOR solo puede ver
   productos y ordenes, y "todos los demas accesos no deben
   aparecer en la vista del vendedor". Es exactamente lo que
   se comprueba aqui.
   ========================================================= */

const enlacesDelMenu = () => within(document.querySelector('aside.rail'))
  .getAllByRole('link').map((e) => e.textContent.trim())

describe('AdminLayout', () => {
  beforeEach(() => simularApi())
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('el ADMINISTRADOR ve el menu completo', () => {
    conSesion(ELROND)
    dibujar(<AdminLayout />, { ruta: '/admin' })

    expect(enlacesDelMenu()).toEqual([
      'Tablero', 'Productos', 'Movimientos', 'Auditoría', 'Jugadores', 'Mercaderes', 'Pedidos', 'Volver a la tienda',
    ])
  })

  it('el VENDEDOR solo ve Tablero, Productos y Pedidos', () => {
    conSesion(CEBADILLA)
    dibujar(<AdminLayout />, { ruta: '/admin' })

    expect(enlacesDelMenu()).toEqual(['Tablero', 'Productos', 'Pedidos', 'Volver a la tienda'])
    expect(screen.queryByText('Personas')).toBeNull()        // el grupo vacio tampoco aparece
  })

  it('muestra quién está en el panel y su cargo', () => {
    conSesion(CEBADILLA)
    dibujar(<AdminLayout />, { ruta: '/admin' })

    const pie = within(document.querySelector('aside.rail .rail-foot'))
    expect(pie.getByText('Cebadilla Mantecona')).toBeTruthy()
    expect(pie.getByText('VENDEDOR')).toBeTruthy()
  })
})
