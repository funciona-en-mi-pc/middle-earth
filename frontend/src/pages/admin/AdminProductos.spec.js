import { cleanup, fireEvent, screen, within } from '@testing-library/react'

import AdminProductos from './AdminProductos.jsx'
import { CATEGORIAS, CEBADILLA, ELROND, PRODUCTOS, conSesion, error, porId, simularApi, sinSesion } from '../../pruebas/apiFalsa.js'
import { dibujar } from '../../pruebas/dibujar.js'

/* =========================================================
   Pruebas de AdminProductos.jsx — Jose, tarea #32
   ---------------------------------------------------------
   El CRUD del catalogo contra la API. Lo importante para la
   evaluacion 3 (IE3.3.3): el VENDEDOR ve la tabla pero no los
   botones; el ADMINISTRADOR crea, edita y borra.
   ========================================================= */

const rutas = (extra = {}) => ({ 'GET /productos': PRODUCTOS, 'GET /categorias': CATEGORIAS, ...extra })
const fila = (nombre) => screen.getByText(nombre).closest('tr')
const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta, { exact: false }), { target: { value: valor } })

describe('AdminProductos', () => {
  afterEach(() => {
    cleanup()
    sinSesion()
  })

  describe('como VENDEDOR (solo mira)', () => {
    beforeEach(() => conSesion(CEBADILLA))

    it('ve el catálogo completo', async () => {
      simularApi(rutas())
      dibujar(<AdminProductos />)

      expect(await screen.findByText('Bastón de Mago')).toBeTruthy()
      expect(screen.getAllByRole('row').length).toBe(PRODUCTOS.length + 1)
    })

    it('no ve ni "Nuevo producto" ni la columna de acciones', async () => {
      simularApi(rutas())
      dibujar(<AdminProductos />)
      await screen.findByText('Bastón de Mago')

      expect(screen.queryByRole('button', { name: 'Nuevo producto' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull()
      expect(screen.getByText(/Vista de consulta/)).toBeTruthy()
    })
  })

  describe('como ADMINISTRADOR', () => {
    beforeEach(() => conSesion(ELROND))

    it('muestra la categoría que trae cada producto', async () => {
      simularApi(rutas())
      dibujar(<AdminProductos />)
      expect(within(await screen.findByText('Lembas').then((e) => e.closest('tr'))).getByText('Pociones')).toBeTruthy()
    })

    it('crear un producto manda los números como números', async () => {
      const api = simularApi(rutas({
        'POST /productos': { ...porId(1), productoId: 9, nombre: 'Anduril', stock: 0 },
      }))
      dibujar(<AdminProductos />)

      fireEvent.click(await screen.findByRole('button', { name: 'Nuevo producto' }))
      escribir('Nombre', 'Anduril')
      escribir('Categoría', '1')
      escribir('Precio en oro', '9000')
      escribir('Nivel requerido', '30')
      fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

      expect(await screen.findByText(/Anduril creado con stock 0/)).toBeTruthy()
      expect(api.llamadas('POST /productos')).toEqual([{ nombre: 'Anduril', categoriaId: 1, precio: 9000, nivelRequerido: 30 }])
    })

    it('el formulario no deja guardar un precio en cero', async () => {
      const api = simularApi(rutas())
      dibujar(<AdminProductos />)

      fireEvent.click(await screen.findByRole('button', { name: 'Nuevo producto' }))
      escribir('Nombre', 'Anduril')
      escribir('Categoría', '1')
      escribir('Precio en oro', '0')
      escribir('Nivel requerido', '30')
      fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

      expect(screen.getByText('El precio debe ser mayor que cero.')).toBeTruthy()
      expect(api.llamadas('POST /productos').length).toBe(0)
    })

    it('editar abre el formulario lleno y manda un PUT', async () => {
      const api = simularApi(rutas({ 'PUT /productos/6': { ...porId(6), precio: 60 } }))
      dibujar(<AdminProductos />)
      await screen.findByText('Lembas')

      fireEvent.click(within(fila('Lembas')).getByRole('button', { name: 'Editar' }))
      expect(screen.getByLabelText('Precio en oro', { exact: false }).value).toBe('50')

      escribir('Precio en oro', '60')
      fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

      expect(await screen.findByText('Lembas actualizado.')).toBeTruthy()
      expect(api.llamadas('PUT /productos/6')[0].precio).toBe(60)
    })

    it('inactivar manda solo el cambio de estado (el backend lo audita)', async () => {
      const api = simularApi(rutas({ 'PUT /productos/6': { ...porId(6), estado: 'INACTIVO' } }))
      dibujar(<AdminProductos />)
      await screen.findByText('Lembas')

      fireEvent.click(within(fila('Lembas')).getByRole('button', { name: 'Inactivar' }))

      expect(await screen.findByText('Lembas ahora está INACTIVO.')).toBeTruthy()
      expect(api.llamadas('PUT /productos/6')[0].estado).toBe('INACTIVO')
    })

    /* Regla 9: el mensaje lo pone el backend */
    it('borrar pregunta antes, y muestra el rechazo del backend', async () => {
      const api = simularApi(rutas({
        'DELETE /productos/4': error(409, 'No se puede eliminar: el producto tiene ventas o movimientos de stock. Dejalo INACTIVO.'),
      }))
      dibujar(<AdminProductos />)
      await screen.findByText('Cota de Mithril')

      fireEvent.click(within(fila('Cota de Mithril')).getByRole('button', { name: 'Eliminar' }))
      expect(api.llamadas('DELETE /productos/4').length).toBe(0)        // todavia solo pregunta

      fireEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }))

      expect(await screen.findByText(/Dejalo INACTIVO/)).toBeTruthy()
      expect(api.llamadas('DELETE /productos/4').length).toBe(1)
    })
  })
})
