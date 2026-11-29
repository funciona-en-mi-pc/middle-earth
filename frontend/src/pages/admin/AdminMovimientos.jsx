import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Badge from 'react-bootstrap/Badge'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Table from 'react-bootstrap/Table'

import Cargando from '../../components/Cargando.jsx'
import { listarMovimientos, reponerStock } from '../../services/inventarioService.js'
import { listarProductos } from '../../services/productoService.js'
import { formatearFechaHora } from '../../utils/formatos.js'
import { useCarga } from '../../utils/useCarga.js'
import { validarStock } from '../../utils/validaciones.js'

/* Panel · Movimientos de stock — DUENO: Jose · tarea #42
   ---------------------------------------------------------
   La tabla MOVIMIENTO_STOCK: el historial completo de
   entradas y salidas del almacen.

   PARA QUE SIRVE ESTA PAGINA EN LA PRESENTACION
   Demuestra la regla de diseno mas importante del proyecto:
   el stock no cambia "por arte de magia". Cada unidad que
   entra o sale tiene su fila, con su motivo y, si vino de una
   venta, con el numero de esa venta.

   Filtrando por un producto se ve su trazabilidad completa,
   que es la prueba 17 del script SQL: la SALIDA por la venta
   y la ENTRADA por la anulacion.

   REPONER STOCK
   Es PKG_INVENTARIO.REPONER_STOCK.
   Suma unidades y deja una ENTRADA sin venta asociada. Es
   tambien la forma de darle stock a un producto nuevo, que
   nace en 0 justamente para que esa primera entrada quede
   registrada.

   SOLO EL ADMINISTRADOR (etapa 3)
   El Anexo 1 deja al VENDEDOR solo con productos y pedidos,
   asi que esta pagina ya no tiene version "de mirar": quien
   no es ADMINISTRADOR ni ve el enlace en el menu, y el
   backend le responde 403. El cargo HERRERO, que antes podia
   reponer, ya no existe.

   Los filtros van a la API como parametros (?productoId=4).
   Cada fila llega con productoNombre incluido. Despues de
   reponer se llama a recargar(). */

const TIPOS = ['ENTRADA', 'SALIDA']

function AdminMovimientos() {
  const [filtroProducto, setFiltroProducto] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [alerta, setAlerta] = useState(null)
  const [reposicion, setReposicion] = useState({ productoId: '', cantidad: '' })
  const [errores, setErrores] = useState({ productoId: '', cantidad: '' })

  const catalogo = useCarga(() => listarProductos())
  const historial = useCarga(() => listarMovimientos({
    productoId: filtroProducto === '' ? undefined : filtroProducto,
    tipo: filtroTipo === '' ? undefined : filtroTipo,
  }), [filtroProducto, filtroTipo])

  const productos = catalogo.datos ?? []
  const movimientos = historial.datos

  const alEscribir = (evento) => {
    const { name, value } = evento.target
    setReposicion((previa) => ({ ...previa, [name]: value }))
  }

  const reponer = async (evento) => {
    evento.preventDefault()

    const revision = {
      productoId: reposicion.productoId === '' ? 'Elige un objeto.' : '',
      /* El SQL exige cantidad > 0 (error -20002), asi que el
         cero no vale aunque validarStock lo acepte. */
      cantidad: validarStock(reposicion.cantidad) ||
        (Number(reposicion.cantidad) <= 0 ? 'La cantidad debe ser mayor que cero.' : ''),
    }
    setErrores(revision)
    if (revision.productoId || revision.cantidad) return

    const intento = await reponerStock(reposicion.productoId, reposicion.cantidad)
    if (!intento.ok) {
      setAlerta({ tipo: 'danger', texto: intento.error })
      return
    }

    setAlerta({
      tipo: 'success',
      texto: `${intento.producto.nombre} quedó con ${intento.producto.stock} unidades.`,
    })
    setReposicion({ productoId: '', cantidad: '' })
    catalogo.recargar()
    historial.recargar()
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Movimientos de stock</h1>
          <p className="lede">
            Cada unidad que entra o sale del almacén deja su rastro aquí.
          </p>
        </div>
      </div>

      {alerta && <Alert variant={alerta.tipo}>{alerta.texto}</Alert>}

      <Form noValidate onSubmit={reponer} className="form-linea">
          <Form.Group controlId="productoId">
            <Form.Label>Reponer objeto</Form.Label>
            <Form.Select
              name="productoId" value={reposicion.productoId} onChange={alEscribir}
              isInvalid={errores.productoId !== ''}
            >
              <option value="">Elige un objeto</option>
              {productos.map((p) => (
                <option key={p.productoId} value={p.productoId}>
                  {p.nombre} (stock {p.stock})
                </option>
              ))}
            </Form.Select>
            <Form.Control.Feedback type="invalid">{errores.productoId}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="cantidad">
            <Form.Label>Unidades</Form.Label>
            <Form.Control
              type="number" name="cantidad" value={reposicion.cantidad} onChange={alEscribir}
              isInvalid={errores.cantidad !== ''}
            />
            <Form.Control.Feedback type="invalid">{errores.cantidad}</Form.Control.Feedback>
          </Form.Group>

          <Button type="submit" className="btn-oro">Reponer</Button>
        </Form>

      <div className="filtros">
        <div className="filtros-grupo">
          <span className="filtros-titulo">Objeto</span>
          <Form.Select
            className="filtro-select"
            aria-label="Filtrar por objeto"
            value={filtroProducto}
            onChange={(e) => setFiltroProducto(e.target.value)}
          >
            <option value="">Todos</option>
            {productos.map((p) => (
              <option key={p.productoId} value={p.productoId}>{p.nombre}</option>
            ))}
          </Form.Select>
        </div>

        <div className="filtros-grupo">
          <span className="filtros-titulo">Tipo</span>
          <button
            type="button"
            className={`filter-btn${filtroTipo === '' ? ' active' : ''}`}
            onClick={() => setFiltroTipo('')}
          >
            Todos
          </button>
          {TIPOS.map((tipo) => (
            <button
              key={tipo}
              type="button"
              className={`filter-btn${filtroTipo === tipo ? ' active' : ''}`}
              onClick={() => setFiltroTipo(tipo)}
            >
              {tipo}
            </button>
          ))}
        </div>
      </div>

      {!movimientos ? (
        <Cargando error={historial.error} />
      ) : movimientos.length === 0 ? (
        <p className="empty-state">No hay movimientos con ese filtro.</p>
      ) : (
        <div className="table-card">
          <Table responsive hover className="mb-0">
            <thead>
              <tr>
                <th className="num">ID</th>
                <th>Fecha</th>
                <th>Objeto</th>
                <th>Tipo</th>
                <th className="num">Cantidad</th>
                <th>Venta</th>
                <th>Motivo</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.slice().reverse().map((m) => (
                <tr key={m.movimientoId}>
                  <td className="num">{m.movimientoId}</td>
                  <td>{formatearFechaHora(m.fechaMovimiento)}</td>
                  <td>{m.productoNombre}</td>
                  <td>
                    <Badge className={m.tipoMovimiento === 'ENTRADA' ? 'ok' : 'alerta'}>
                      {m.tipoMovimiento}
                    </Badge>
                  </td>
                  <td className="num">{m.cantidad}</td>
                  {/* Una reposicion no viene de ninguna venta */}
                  <td>{m.ventaId ? `ME-${m.ventaId}` : '—'}</td>
                  <td>{m.observacion}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </>
  )
}

export default AdminMovimientos
