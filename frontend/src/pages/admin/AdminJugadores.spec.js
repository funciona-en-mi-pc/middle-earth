import { cleanup, fireEvent, screen, within } from '@testing-library/react'

import AdminJugadores from './AdminJugadores.jsx'
import { ELROND, RAZAS, conSesion, error, simularApi, sinSesion } from '../../pruebas/apiFalsa.js'
import { dibujar } from '../../pruebas/dibujar.js'

/* Pruebas de AdminJugadores.jsx — Javier, tarea #28.
   Solo el ADMINISTRADOR entra (RutaProtegida lo prueba aparte).
   Cada jugador llega con razaNombre y cantidadVentas. */

const JUGADORES = [
  { jugadorId: 1, razaId: 1, razaNombre: 'Hobbit', nombre: 'Frodo Bolsón', nivel: 5, email: 'frodo@comarca.me', estado: 'ACTIVO', cantidadVentas: 2 },
  { jugadorId: 6, razaId: 4, razaNombre: 'Humano', nombre: 'Boromir', nivel: 22, email: 'boromir@gondor.me', estado: 'INACTIVO', cantidadVentas: 0 },
]

const rutas = (extra = {}) => ({ 'GET /jugadores': JUGADORES, 'GET /razas': RAZAS, ...extra })
const fila = (nombre) => screen.getByText(nombre).closest('tr')
const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta, { exact: false }), { target: { value: valor } })

describe('AdminJugadores', () => {
  beforeEach(() => conSesion(ELROND))
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('lista a los jugadores con su raza y sus ventas, incluidos los INACTIVOS', async () => {
    simularApi(rutas())
    dibujar(<AdminJugadores />)

    const frodo = within((await screen.findByText('Frodo Bolsón')).closest('tr'))
    expect(frodo.getByText('Hobbit')).toBeTruthy()
    expect(frodo.getByText('2')).toBeTruthy()
    expect(within(fila('Boromir')).getByText('INACTIVO')).toBeTruthy()
  })

  it('editar el nivel manda un PUT con el nivel como número', async () => {
    const api = simularApi(rutas({ 'PUT /jugadores/1': { ...JUGADORES[0], nivel: 6 } }))
    dibujar(<AdminJugadores />)
    await screen.findByText('Frodo Bolsón')

    fireEvent.click(within(fila('Frodo Bolsón')).getByRole('button', { name: 'Editar' }))
    escribir('Nivel', '6')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Frodo Bolsón actualizado.')).toBeTruthy()
    expect(api.llamadas('PUT /jugadores/1')[0].nivel).toBe(6)
    expect(api.llamadas('PUT /jugadores/1')[0].password).toBe('')     // vacia = no se cambia
  })

  it('activar a Boromir manda el nuevo estado', async () => {
    const api = simularApi(rutas({ 'PUT /jugadores/6': { ...JUGADORES[1], estado: 'ACTIVO' } }))
    dibujar(<AdminJugadores />)
    await screen.findByText('Boromir')

    fireEvent.click(within(fila('Boromir')).getByRole('button', { name: 'Activar' }))

    expect(await screen.findByText('Boromir ahora está ACTIVO.')).toBeTruthy()
    expect(api.llamadas('PUT /jugadores/6')[0].estado).toBe('ACTIVO')
  })

  /* Regla 9 */
  it('borrar a un jugador con ventas muestra el rechazo del backend', async () => {
    simularApi(rutas({ 'DELETE /jugadores/1': error(409, 'No se puede eliminar: el jugador tiene 2 venta(s). Dejalo INACTIVO.') }))
    dibujar(<AdminJugadores />)
    await screen.findByText('Frodo Bolsón')

    fireEvent.click(within(fila('Frodo Bolsón')).getByRole('button', { name: 'Eliminar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }))

    expect(await screen.findByText(/tiene 2 venta\(s\)/)).toBeTruthy()
  })

  it('cancelar el borrado no llama al backend', async () => {
    const api = simularApi(rutas())
    dibujar(<AdminJugadores />)
    await screen.findByText('Boromir')

    fireEvent.click(within(fila('Boromir')).getByRole('button', { name: 'Eliminar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(api.llamadas('DELETE /jugadores/6').length).toBe(0)
  })
})
