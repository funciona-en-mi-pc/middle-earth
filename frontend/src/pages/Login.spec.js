import { cleanup, fireEvent, screen } from '@testing-library/react'

import Login from './Login.jsx'
import { ARAGORN, ELROND, conSesion, error, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { dibujar } from '../pruebas/dibujar.js'

/* =========================================================
   Pruebas de Login.jsx — Javier, tareas #8 y #9
   ---------------------------------------------------------
   El formulario valida la FORMA (correo valido, largo de la
   clave) antes de molestar al servidor. El FONDO (existe la
   cuenta, esta activa) lo decide el backend, y su mensaje se
   muestra tal cual.
   ========================================================= */

const ver = (ruta = '/login') => dibujar(<Login />, {
  ruta,
  patron: '/login',
  destinos: { '/': 'Estoy en la tienda', '/admin': 'Estoy en el panel' },
})

const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta, { exact: false }), { target: { value: valor } })
const salirDe = (etiqueta) => fireEvent.blur(screen.getByLabelText(etiqueta, { exact: false }))
const entrar = () => fireEvent.click(screen.getByRole('button', { name: 'Entrar al reino' }))

describe('Login', () => {
  beforeEach(() => sinSesion())
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('dibuja el formulario', () => {
    simularApi()
    ver()

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
    expect(screen.getByText('Crea tu héroe').getAttribute('href')).toBe('/registro')
  })

  /* El motivo viaja en la URL desde RutaProtegida */
  it('explica por qué se llegó aquí', () => {
    simularApi()
    ver('/login?motivo=compra')
    expect(screen.getByText('Inicia sesión para terminar tu compra.')).toBeTruthy()
  })

  /* Estado: el error aparece al salir del campo, no antes */
  it('marca un correo mal escrito al salir del campo', () => {
    simularApi()
    ver()

    escribir('Correo', 'aragorn.me')
    expect(screen.queryByText(/Escribe un correo valido/)).toBeNull()

    salirDe('Correo')
    expect(screen.getByText('Escribe un correo válido, por ejemplo aragorn@gondor.me')).toBeTruthy()
  })

  it('con los campos vacíos no llama al servidor', () => {
    const api = simularApi()
    ver()

    entrar()

    expect(screen.getByText('Revisa los campos marcados antes de continuar.')).toBeTruthy()
    expect(api.llamadas('POST /auth/login').length).toBe(0)
  })

  it('un jugador entra y va a la tienda', async () => {
    const api = simularApi({ 'POST /auth/login': { token: 't', usuario: ARAGORN } })
    ver()

    escribir('Correo', ' aragorn@gondor.me ')
    escribir('Contraseña', 'aragorn123')
    entrar()

    expect(await screen.findByText('Estoy en la tienda')).toBeTruthy()
    expect(api.llamadas('POST /auth/login')).toEqual([{ email: 'aragorn@gondor.me', password: 'aragorn123' }])
  })

  it('un mercader entra y va al panel', async () => {
    simularApi({ 'POST /auth/login': { token: 't', usuario: ELROND } })
    ver()

    escribir('Correo', 'elrond@rivendel.me')
    escribir('Contraseña', 'elrond123')
    entrar()

    expect(await screen.findByText('Estoy en el panel')).toBeTruthy()
  })

  it('muestra el mensaje del backend si la clave no es correcta', async () => {
    simularApi({ 'POST /auth/login': error(401, 'Correo o contraseña incorrectos.') })
    ver()

    escribir('Correo', 'aragorn@gondor.me')
    escribir('Contraseña', 'malamala')
    entrar()

    expect(await screen.findByText('Correo o contraseña incorrectos.')).toBeTruthy()
  })

  /* Regla 1: Boromir esta INACTIVO */
  it('muestra el rechazo de una cuenta inactiva', async () => {
    simularApi({ 'POST /auth/login': error(401, 'Jugador inexistente o inactivo.') })
    ver()

    escribir('Correo', 'boromir@gondor.me')
    escribir('Contraseña', 'boromir123')
    entrar()

    expect(await screen.findByText('Jugador inexistente o inactivo.')).toBeTruthy()
  })

  it('quien ya tiene sesión no ve el login', () => {
    conSesion(ARAGORN)
    simularApi()
    ver()
    expect(screen.getByText('Estoy en la tienda')).toBeTruthy()
  })
})
