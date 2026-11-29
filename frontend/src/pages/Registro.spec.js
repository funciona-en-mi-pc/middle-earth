import { cleanup, fireEvent, screen } from '@testing-library/react'

import Registro from './Registro.jsx'
import { RAZAS, error, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* Pruebas de Registro.jsx — Javier, tarea #18.
   Las razas vienen de GET /razas; el alta es POST /jugadores,
   que el backend crea siempre en nivel 1 y ACTIVO. */

const ver = () => dibujar(<Registro />, { ruta: '/registro', patron: '/registro' })
const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta, { exact: false }), { target: { value: valor } })

async function llenar() {
  await screen.findByRole('radio', { name: 'Hobbit' })
  escribir('Nombre', 'Samsagaz Gamyi')
  escribir('Correo', 'sam@comarca.me')
  fireEvent.click(screen.getByRole('radio', { name: 'Hobbit' }))
  fireEvent.change(screen.getByLabelText(/^Contraseña/), { target: { value: 'papas123' } })
  escribir('Repite la contraseña', 'papas123')
}

const crear = () => fireEvent.click(screen.getByRole('button', { name: 'Crear mi héroe' }))

describe('Registro', () => {
  beforeEach(() => sinSesion())
  afterEach(cleanup)

  it('las cartas de raza vienen del backend, una por raza', async () => {
    simularApi({ 'GET /razas': RAZAS })
    ver()

    expect(await screen.findByRole('radio', { name: 'Mago' })).toBeTruthy()
    expect(screen.getAllByRole('radio').length).toBe(RAZAS.length)
  })

  it('al elegir una carta muestra el lema de esa raza', async () => {
    simularApi({ 'GET /razas': RAZAS })
    ver()

    fireEvent.click(await screen.findByRole('radio', { name: 'Enano' }))

    expect(screen.getByRole('radio', { name: 'Enano' }).checked).toBeTrue()
    expect(screen.getByText('Hacha firme y barba larga.')).toBeTruthy()
  })

  it('con campos vacíos no llama al servidor', async () => {
    const api = simularApi({ 'GET /razas': RAZAS })
    ver()
    await screen.findByRole('radio', { name: 'Hobbit' })

    crear()

    expect(screen.getByText('Revisa los campos marcados antes de continuar.')).toBeTruthy()
    expect(api.llamadas('POST /jugadores').length).toBe(0)
  })

  it('avisa si las contraseñas no coinciden', async () => {
    simularApi({ 'GET /razas': RAZAS })
    ver()
    await llenar()
    escribir('Repite la contraseña', 'otra1234')

    crear()

    expect(screen.getByText(/no coinciden/)).toBeTruthy()
  })

  it('manda los datos al backend y confirma la cuenta', async () => {
    const api = simularApi({ 'GET /razas': RAZAS, 'POST /jugadores': { jugadorId: 7, nombre: 'Samsagaz Gamyi', nivel: 1 } })
    ver()
    await llenar()

    crear()

    expect(await screen.findByText('Cuenta creada. Ya puedes entrar al reino.')).toBeTruthy()
    expect(api.llamadas('POST /jugadores')).toEqual([
      { nombre: 'Samsagaz Gamyi', email: 'sam@comarca.me', razaId: 1, password: 'papas123' },
    ])
  })

  it('un correo repetido muestra el mensaje del backend', async () => {
    simularApi({ 'GET /razas': RAZAS, 'POST /jugadores': error(409, 'Ese correo ya tiene una cuenta en el reino.') })
    ver()
    await llenar()

    crear()

    expect(await screen.findByText('Ese correo ya tiene una cuenta en el reino.')).toBeTruthy()
  })

  it('llega con la raza elegida si viene desde el Inicio (/registro?raza=3)', async () => {
    simularApi({ 'GET /razas': RAZAS })
    dibujar(<Registro />, { ruta: '/registro?raza=3', patron: '/registro' })

    expect((await screen.findByRole('radio', { name: 'Enano' })).checked).toBeTrue()
    expect(screen.getByText('Hacha firme y barba larga.')).toBeTruthy()
  })
})
