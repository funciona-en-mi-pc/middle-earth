import { cleanup, fireEvent, screen, within } from '@testing-library/react'

import AdminMercaderes from './AdminMercaderes.jsx'
import { ELROND, conSesion, error, simularApi, sinSesion } from '../../pruebas/apiFalsa.js'
import { dibujar } from '../../pruebas/dibujar.js'

/* Pruebas de AdminMercaderes.jsx — Javier, tarea #44.
   Los cargos son los dos del Anexo 1: ADMINISTRADOR y VENDEDOR. */

const MERCADERES = [
  { mercaderId: 7, nombre: 'Cebadilla Mantecona', cargo: 'VENDEDOR', email: 'cebadilla@pony.me', estado: 'ACTIVO', cantidadVentas: 3 },
  { mercaderId: 8, nombre: 'Elrond', cargo: 'ADMINISTRADOR', email: 'elrond@rivendel.me', estado: 'ACTIVO', cantidadVentas: 0 },
  { mercaderId: 10, nombre: 'Grima Lengua de Serpiente', cargo: 'VENDEDOR', email: 'grima@isengard.me', estado: 'INACTIVO', cantidadVentas: 0 },
]

const fila = (nombre) => screen.getByText(nombre).closest('tr')
const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta, { exact: false }), { target: { value: valor } })

describe('AdminMercaderes', () => {
  beforeEach(() => conSesion(ELROND))
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('lista el personal con su cargo y sus ventas atendidas', async () => {
    simularApi({ 'GET /mercaderes': MERCADERES })
    dibujar(<AdminMercaderes />)

    const cebadilla = within((await screen.findByText('Cebadilla Mantecona')).closest('tr'))
    expect(cebadilla.getByText('VENDEDOR')).toBeTruthy()
    expect(cebadilla.getByText('3')).toBeTruthy()
    expect(within(fila('Grima Lengua de Serpiente')).getByText('INACTIVO')).toBeTruthy()
  })

  it('el selector de cargo solo ofrece ADMINISTRADOR y VENDEDOR', async () => {
    simularApi({ 'GET /mercaderes': MERCADERES })
    dibujar(<AdminMercaderes />)

    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo mercader' }))

    const opciones = within(screen.getByLabelText('Cargo', { exact: false })).getAllByRole('option').map((o) => o.value)
    expect(opciones.filter(Boolean)).toEqual(['ADMINISTRADOR', 'VENDEDOR'])
  })

  it('crear un mercader manda sus datos', async () => {
    const api = simularApi({
      'GET /mercaderes': MERCADERES,
      'POST /mercaderes': { mercaderId: 11, nombre: 'Barliman', cargo: 'VENDEDOR', email: 'b@pony.me', estado: 'ACTIVO', cantidadVentas: 0 },
    })
    dibujar(<AdminMercaderes />)

    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo mercader' }))
    escribir('Nombre', 'Barliman')
    escribir('Correo', 'b@pony.me')
    escribir('Cargo', 'VENDEDOR')
    fireEvent.change(screen.getByLabelText(/^Contraseña/), { target: { value: 'pony123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Barliman creado como VENDEDOR.')).toBeTruthy()
    expect(api.llamadas('POST /mercaderes')[0]).toEqual(jasmine.objectContaining({ nombre: 'Barliman', cargo: 'VENDEDOR', password: 'pony123' }))
  })

  it('no se puede inactivar al único administrador: lo dice el backend', async () => {
    simularApi({
      'GET /mercaderes': MERCADERES,
      'PUT /mercaderes/8': error(409, 'No puedes dejar el reino sin ningún ADMINISTRADOR activo.'),
    })
    dibujar(<AdminMercaderes />)
    await screen.findByText('Elrond')

    fireEvent.click(within(fila('Elrond')).getByRole('button', { name: 'Inactivar' }))

    expect(await screen.findByText('No puedes dejar el reino sin ningún ADMINISTRADOR activo.')).toBeTruthy()
  })
})
