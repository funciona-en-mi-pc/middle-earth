import { volarAlCarrito } from './volarAlCarrito.js'

/* Pruebas de volarAlCarrito: que no rompa nada cuando no puede
   volar, y que la copia desaparezca al terminar. */

describe('volarAlCarrito', () => {
  let imagen
  let carrito

  beforeEach(() => {
    imagen = document.createElement('img')
    Object.assign(imagen.style, { width: '100px', height: '80px', display: 'block' })
    carrito = document.createElement('a')
    carrito.className = 'btn-carrito'
    Object.assign(carrito.style, { width: '60px', height: '30px', display: 'block' })
    document.body.append(imagen, carrito)
  })

  afterEach(() => {
    imagen.remove()
    carrito.remove()
  })

  it('sin imagen no hace nada', () => {
    expect(volarAlCarrito(null)).toBeFalse()
  })

  it('sin boton del carrito a la vista no hace nada', () => {
    carrito.remove()
    expect(volarAlCarrito(imagen)).toBeFalse()
  })

  it('con movimiento reducido no vuela', () => {
    spyOn(window, 'matchMedia').and.returnValue({ matches: true })
    expect(volarAlCarrito(imagen)).toBeFalse()
  })

  it('vuela una copia y la borra al terminar', async () => {
    spyOn(window, 'matchMedia').and.returnValue({ matches: false })
    const antes = document.images.length

    expect(volarAlCarrito(imagen)).toBeTrue()
    expect(document.images.length).toBe(antes + 1)

    await new Promise((listo) => setTimeout(listo, 900))
    expect(document.images.length).toBe(antes)
  })
})
