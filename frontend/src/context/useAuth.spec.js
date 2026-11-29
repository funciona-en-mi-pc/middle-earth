import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import AuthProvider from './AuthProvider.jsx'
import { useAuth } from './useAuth.js'
import { ARAGORN, conSesion, error, simularApi, sinSesion } from '../pruebas/apiFalsa.js'
import { esperarQue } from '../pruebas/dibujar.js'

/* =========================================================
   Pruebas del contexto de sesion — Javier, tarea #36
   ---------------------------------------------------------
   El login ahora viaja al backend, y la sesion guardada es el
   token JWT. Aqui se prueba lo que la evaluacion 3 pide del
   frontend (IE3.3.2): que la sesion se mantenga al recargar,
   y que se cierre sola si el servidor dice que ya no vale.

   Hace falta un componente de mentira porque useAuth es un
   hook: solo se puede llamar dentro de un componente.
   ========================================================= */

const RESPUESTA_LOGIN = { token: 'token-nuevo', usuario: ARAGORN }

function Espia() {
  const { usuario, login, logout } = useAuth()

  return (
    <div>
      <p>{usuario ? `Dentro: ${usuario.nombre}` : 'Nadie ha entrado'}</p>
      <button type="button" onClick={() => login('aragorn@gondor.me', 'aragorn123')}>Entrar</button>
      <button type="button" onClick={logout}>Salir</button>
    </div>
  )
}

const pulsar = (texto) => fireEvent.click(screen.getByRole('button', { name: texto }))
const guardada = () => JSON.parse(localStorage.getItem('me_sesion'))

describe('contexto de sesión', () => {
  beforeEach(() => sinSesion())

  afterEach(() => {
    cleanup()
    sinSesion()
  })

  it('useAuth fuera del proveedor avisa con un mensaje claro', () => {
    /* React escribe el error en la consola aunque la prueba lo
       capture; se silencia para no ensuciar la salida. */
    spyOn(console, 'error')
    expect(() => render(<Espia />)).toThrowError(/useAuth se uso fuera de <AuthProvider>/)
  })

  describe('dentro del proveedor', () => {
    const dibujar = () => render(<AuthProvider><Espia /></AuthProvider>)

    it('empieza sin nadie dentro', () => {
      simularApi()
      dibujar()
      expect(screen.getByText('Nadie ha entrado')).toBeTruthy()
    })

    it('login manda correo y clave al servidor y guarda el token', async () => {
      const api = simularApi({ 'POST /auth/login': RESPUESTA_LOGIN })
      dibujar()

      pulsar('Entrar')

      expect(await screen.findByText('Dentro: Aragorn')).toBeTruthy()
      expect(api.llamadas('POST /auth/login')).toEqual([{ email: 'aragorn@gondor.me', password: 'aragorn123' }])
      expect(guardada().token).toBe('token-nuevo')
    })

    it('un login rechazado no cambia nada', async () => {
      const api = simularApi({ 'POST /auth/login': error(401, 'Correo o contraseña incorrectos.') })
      dibujar()

      pulsar('Entrar')
      await Promise.resolve()

      expect(api.llamadas('POST /auth/login').length).toBe(1)
      expect(screen.getByText('Nadie ha entrado')).toBeTruthy()
      expect(guardada()).toBeNull()
    })

    it('logout saca al usuario y borra el token', async () => {
      simularApi({ 'POST /auth/login': RESPUESTA_LOGIN })
      dibujar()
      pulsar('Entrar')
      await screen.findByText('Dentro: Aragorn')

      pulsar('Salir')

      expect(screen.getByText('Nadie ha entrado')).toBeTruthy()
      expect(guardada()).toBeNull()
    })

    /* IE3.3.2: la sesion sobrevive a una recarga de pagina */
    it('con una sesión guardada arranca dentro y renueva el token', async () => {
      conSesion(ARAGORN)
      const api = simularApi({ 'POST /auth/renovar': { token: 'token-renovado', usuario: ARAGORN } })

      dibujar()

      expect(screen.getByText('Dentro: Aragorn')).toBeTruthy()      // al instante, sin esperar
      await esperarQue(() => guardada().token === 'token-renovado')
      expect(api.llamadas('POST /auth/renovar').length).toBe(1)
    })

    it('si el servidor rechaza el token guardado, la sesión se cierra sola', async () => {
      conSesion(ARAGORN)
      simularApi({ 'POST /auth/renovar': error(401, 'La sesión ya no es válida.') })

      dibujar()

      expect(await screen.findByText('Nadie ha entrado')).toBeTruthy()
      expect(guardada()).toBeNull()
    })

    it('sin conexión con el servidor la sesión NO se pierde', async () => {
      conSesion(ARAGORN)
      spyOn(window, 'fetch').and.rejectWith(new TypeError('Failed to fetch'))

      dibujar()
      await new Promise((ok) => setTimeout(ok, 0))

      expect(screen.getByText('Dentro: Aragorn')).toBeTruthy()
      expect(guardada()).not.toBeNull()
    })
  })
})
