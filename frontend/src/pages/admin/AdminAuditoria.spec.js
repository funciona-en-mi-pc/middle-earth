import { cleanup, fireEvent, screen } from '@testing-library/react'

import AdminAuditoria from './AdminAuditoria.jsx'
import { ELROND, PRODUCTOS, conSesion, simularApi, sinSesion } from '../../pruebas/apiFalsa.js'
import { dibujar, esperarQue } from '../../pruebas/dibujar.js'

/* Pruebas de AdminAuditoria.jsx — Javier, tarea #43.
   Solo mira: las filas las escribe el backend al editar un
   producto (regla 10). */

const FILAS = [
  { auditoriaId: 1, productoId: 6, productoNombre: 'Lembas', fechaCambio: '2026-11-10T15:30:00Z', usuarioBd: 'elrond@rivendel.me', campoModificado: 'PRECIO', valorAnterior: '50', valorNuevo: '60' },
  { auditoriaId: 2, productoId: 3, productoNombre: 'Hacha Enana', fechaCambio: '2026-11-10T16:00:00Z', usuarioBd: 'elrond@rivendel.me', campoModificado: 'ESTADO', valorAnterior: 'ACTIVO', valorNuevo: 'INACTIVO' },
]

describe('AdminAuditoria', () => {
  beforeEach(() => conSesion(ELROND))
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('muestra cada cambio con quien lo hizo; el precio en oro', async () => {
    simularApi({ 'GET /productos': PRODUCTOS, 'GET /auditoria': FILAS })
    dibujar(<AdminAuditoria />)

    expect(await screen.findByText('60 oro')).toBeTruthy()
    expect(screen.getByText('50 oro')).toBeTruthy()
    expect(screen.getAllByText('elrond@rivendel.me').length).toBe(2)
    expect(screen.getByText('INACTIVO')).toBeTruthy()
  })

  it('cuenta los cambios registrados', async () => {
    simularApi({ 'GET /productos': PRODUCTOS, 'GET /auditoria': FILAS })
    dibujar(<AdminAuditoria />)
    await screen.findByText('60 oro')
    expect(screen.getByText('2', { selector: '.n' })).toBeTruthy()
  })

  it('filtrar por campo se le pide al backend', async () => {
    const api = simularApi({ 'GET /productos': PRODUCTOS, 'GET /auditoria': FILAS })
    dibujar(<AdminAuditoria />)
    await screen.findByText('60 oro')

    fireEvent.click(screen.getByRole('button', { name: 'PRECIO' }))

    await esperarQue(() => api.consultas('GET /auditoria').some((c) => c.get('campo') === 'precio'))
  })

  it('sin cambios, lo dice', async () => {
    simularApi({ 'GET /productos': PRODUCTOS, 'GET /auditoria': [] })
    dibujar(<AdminAuditoria />)
    expect(await screen.findByText('Todavía no se ha cambiado ningún precio ni ningún estado.')).toBeTruthy()
  })
})
