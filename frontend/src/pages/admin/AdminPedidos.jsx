import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Badge from 'react-bootstrap/Badge'
import Button from 'react-bootstrap/Button'
import Table from 'react-bootstrap/Table'

import Cargando from '../../components/Cargando.jsx'

import { useAuth } from '../../context/useAuth.js'
import { anularVenta, listarVentas } from '../../services/ventaService.js'
import { formatearFecha, formatearNumero, formatearOro } from '../../utils/formatos.js'
import { useCarga } from '../../utils/useCarga.js'

/* Panel · Pedidos — DUENO: Jose · tarea #41
   ---------------------------------------------------------
   La tabla VENTA completa: todas las ventas del reino, de
   todos los jugadores, con su jugador, su mercader, su total
   y su estado.

   ANULAR DESDE AQUI
   Es PKG_VENTAS.ANULAR_VENTA: devuelve el stock producto por
   producto, deja una ENTRADA por cada uno (regla 7) y marca
   la venta como ANULADA. No se puede anular dos veces.

   EL ORO FACTURADO
   Solo suma las CONFIRMADAS. Una venta anulada devolvio su
   stock, asi que no factura.

   Solo el ADMINISTRADOR puede anular. El VENDEDOR ve la lista
   sin la columna de acciones (Anexo 1).

   CADA VENTA LLEGA COMPLETA (etapa 3)
   Con el nombre del jugador y del mercader, el total y la
   cantidad ya calculados por el backend: una sola peticion
   para toda la tabla. Despues de anular se llama a recargar(). */

const COLOR_ESTADO = {
  CONFIRMADA: 'ok',
  ANULADA: 'alerta',
  ABIERTA: 'aviso',
}

const ESTADOS = ['CONFIRMADA', 'ABIERTA', 'ANULADA']

function AdminPedidos() {
  const { usuario } = useAuth()
  const puedeTocar = usuario.cargo === 'ADMINISTRADOR'

  const [filtro, setFiltro] = useState('')
  const [alerta, setAlerta] = useState(null)

  /* Se piden TODAS una vez y se filtran aqui: el oro
     facturado necesita las confirmadas aunque el filtro
     muestre otra cosa. */
  const { datos: todas, error, recargar } = useCarga(() => listarVentas())

  const ventas = (todas ?? []).filter((v) => filtro === '' || v.estado === filtro)
  const facturado = (todas ?? [])
    .filter((v) => v.estado === 'CONFIRMADA')
    .reduce((suma, v) => suma + v.total, 0)

  const anular = async (venta) => {
    const intento = await anularVenta(venta.ventaId)
    setAlerta(intento.ok
      ? { tipo: 'success', texto: `Venta ME-${venta.ventaId} anulada. El stock volvió al almacén.` }
      : { tipo: 'danger', texto: intento.error })
    recargar()
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Pedidos</h1>
          <p className="lede">Todas las ventas del reino. Anular devuelve el stock al almacén.</p>
        </div>
        <div className="kpi kpi-suelto">
          <span className="n">{formatearNumero(facturado)}</span>
          <span className="l">Oro facturado</span>
        </div>
      </div>

      {alerta && <Alert variant={alerta.tipo}>{alerta.texto}</Alert>}

      <div className="filtros">
        <div className="filtros-grupo">
          <span className="filtros-titulo">Estado</span>
          <button
            type="button"
            className={`filter-btn${filtro === '' ? ' active' : ''}`}
            onClick={() => setFiltro('')}
          >
            Todas
          </button>
          {ESTADOS.map((estado) => (
            <button
              key={estado}
              type="button"
              className={`filter-btn${filtro === estado ? ' active' : ''}`}
              onClick={() => setFiltro(estado)}
            >
              {estado}
            </button>
          ))}
        </div>
      </div>

      {!todas ? (
        <Cargando error={error} />
      ) : ventas.length === 0 ? (
        <p className="empty-state">No hay ventas con ese filtro.</p>
      ) : (
        <div className="table-card">
          <Table responsive hover className="mb-0">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Jugador</th>
                <th>Mercader</th>
                <th className="num">Objetos</th>
                <th className="num">Total</th>
                <th>Estado</th>
                {puedeTocar && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {ventas.slice().reverse().map((venta) => (
                <tr key={venta.ventaId}>
                  <td>ME-{venta.ventaId}</td>
                  <td>{formatearFecha(venta.fechaVenta)}</td>
                  <td>{venta.jugadorNombre}</td>
                  <td>{venta.mercaderNombre}</td>
                  <td className="num">{venta.cantidadProductos}</td>
                  <td className="num">{formatearOro(venta.total)}</td>
                  <td>
                    <Badge className={COLOR_ESTADO[venta.estado]}>{venta.estado}</Badge>
                  </td>
                  {puedeTocar && (
                    <td className="acciones">
                      {/* Una venta ya anulada no se puede anular de nuevo */}
                      <Button
                        size="sm"
                        className="btn-linea"
                        disabled={venta.estado === 'ANULADA'}
                        onClick={() => anular(venta)}
                      >
                        Anular
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </>
  )
}

export default AdminPedidos
