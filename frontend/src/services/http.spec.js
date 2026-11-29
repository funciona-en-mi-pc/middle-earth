import { conFiltros, consultar, consultarUno, pedir } from './http.js'
import { ARAGORN, conSesion, error, simularApi, sinSesion } from '../pruebas/apiFalsa.js'

/* =========================================================
   Pruebas de http.js — la puerta hacia el backend
   ---------------------------------------------------------
   Es la unica pieza que habla con el servidor, asi que aqui se
   comprueba lo que todas las paginas dan por hecho: que el
   token viaja, que los errores llegan con su mensaje y que un
   401 cierra la sesion.
   ========================================================= */

describe('http.js', () => {
  beforeEach(() => sinSesion())
  afterEach(() => sinSesion())

  it('pide a /api/v1 y devuelve los datos', async () => {
    simularApi({ 'GET /categorias': [{ categoriaId: 1, nombre: 'Armas' }] })

    const respuesta = await pedir('/categorias')

    expect(respuesta).toEqual({ ok: true, datos: [{ categoriaId: 1, nombre: 'Armas' }] })
    expect(window.fetch.calls.mostRecent().args[0]).toBe('/api/v1/categorias')
  })

  it('con sesión, manda el token en la cabecera Authorization', async () => {
    conSesion(ARAGORN)
    const api = simularApi({ 'GET /carrito': { ventaId: 1001 } })

    await pedir('/carrito')

    expect(api.todas()[0].cabeceras.Authorization).toBe('Bearer token-de-prueba')
  })

  it('sin sesión no manda Authorization', async () => {
    const api = simularApi({ 'GET /productos': [] })
    await pedir('/productos')
    expect(api.todas()[0].cabeceras.Authorization).toBeUndefined()
  })

  it('manda el cuerpo como JSON', async () => {
    const api = simularApi({ 'POST /auth/login': {} })

    await pedir('/auth/login', { metodo: 'POST', cuerpo: { email: 'a@b.me' } })

    expect(api.llamadas('POST /auth/login')).toEqual([{ email: 'a@b.me' }])
    expect(api.todas()[0].cabeceras['Content-Type']).toBe('application/json')
  })

  it('un error del backend llega con su mensaje y su código', async () => {
    simularApi({ 'POST /carrito/productos': error(409, 'Stock insuficiente. Disponible: 3') })

    const respuesta = await pedir('/carrito/productos', { metodo: 'POST', cuerpo: {} })

    expect(respuesta).toEqual({ ok: false, estado: 409, error: 'Stock insuficiente. Disponible: 3' })
  })

  it('un 204 sin cuerpo es ok con datos null', async () => {
    simularApi({ 'DELETE /carrito': { __vacio: true } })
    expect(await pedir('/carrito', { metodo: 'DELETE' })).toEqual({ ok: true, datos: null })
  })

  it('si el servidor no responde, lo dice en vez de romperse', async () => {
    spyOn(window, 'fetch').and.rejectWith(new TypeError('Failed to fetch'))

    const respuesta = await pedir('/productos')

    expect(respuesta).toEqual({ ok: false, estado: 0, error: 'No se pudo conectar con el servidor.' })
  })

  it('un 401 con sesión guardada borra la sesión y avisa a la app', async () => {
    conSesion(ARAGORN)
    simularApi({ 'GET /ventas/mias': error(401, 'Inicia sesión para continuar.') })
    const aviso = jasmine.createSpy('aviso')
    window.addEventListener('sesion-vencida', aviso)

    await pedir('/ventas/mias')

    expect(localStorage.getItem('me_sesion')).toBeNull()
    expect(aviso).toHaveBeenCalled()
    window.removeEventListener('sesion-vencida', aviso)
  })

  it('consultar lanza el error para que useCarga lo muestre', async () => {
    simularApi({ 'GET /ventas': error(403, 'No tienes permiso para hacer esto.') })
    await expectAsync(consultar('/ventas')).toBeRejectedWithError('No tienes permiso para hacer esto.')
  })

  it('consultarUno convierte un 404 en null: "no encontrado" no es una falla', async () => {
    simularApi({ 'GET /productos/999': error(404, 'Producto inexistente.') })
    expect(await consultarUno('/productos/999')).toBeNull()
  })

  it('conFiltros arma la consulta y se salta lo vacío', () => {
    expect(conFiltros('/productos', { categoriaId: 1, soloActivos: true, nivelMaximo: undefined }))
      .toBe('/productos?categoriaId=1&soloActivos=true')
    expect(conFiltros('/productos', { soloActivos: false, categoriaId: '' })).toBe('/productos')
  })
})
