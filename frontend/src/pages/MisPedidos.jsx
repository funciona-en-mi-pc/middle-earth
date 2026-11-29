import Badge from 'react-bootstrap/Badge'
import Container from 'react-bootstrap/Container'
import Table from 'react-bootstrap/Table'
import { Link } from 'react-router-dom'

import Cargando from '../components/Cargando.jsx'
import CintaRegion from '../components/CintaRegion.jsx'
import { misPedidos } from '../services/ventaService.js'
import { contarObjetos, formatearFecha, formatearOro } from '../utils/formatos.js'
import { useCarga } from '../utils/useCarga.js'

/* Mis pedidos — DUENO: Javier · tarea #26
   ---------------------------------------------------------
   El historial de compras del jugador: la tabla VENTA con su
   DETALLE_VENTA.

   USA EL ventaService DE JOSE
   misPedidos() ya deja fuera las ventas ABIERTAS, porque una
   venta abierta es el carrito, no un pedido. Por eso aqui no
   hay ningun filtro: el backend ya decidio.

   DE QUIEN SON LOS PEDIDOS LO DICE EL TOKEN (etapa 3)
   Antes se pedia ventasDeJugador(usuario.id). Ahora no se
   manda ningun id: el servidor saca al jugador del token, asi
   que nadie puede ver los pedidos de otro cambiando un numero.

   Cada venta llega con sus lineas, su total y el nombre de
   cada objeto: una sola peticion para toda la pagina.

   POR QUE SE MUESTRA EL PRECIO DEL DETALLE
   Porque DETALLE_VENTA guarda el precio del dia de la compra
   (regla 8). Si leyeramos el precio actual del producto, al
   subir el precio de la Espada Dardo cambiaria el total de
   las ventas antiguas, y la boleta mentiria. */

/* Cada estado con su color. La clase la define styles.css.
   ABIERTA no aparece: misPedidos() ya deja fuera el carrito,
   asi que aqui solo llegan CONFIRMADA y ANULADA. */
const COLOR_ESTADO = {
  CONFIRMADA: 'ok',
  ANULADA: 'alerta',
}

/* Una fila por cada pedido, con sus lineas debajo. */
function Pedido({ venta }) {
  return (
    <article className="pedido">
      <header className="pedido-cabecera">
        <div>
          <span className="pedido-numero">Pedido ME-{venta.ventaId}</span>
          <span className="pedido-fecha">{formatearFecha(venta.fechaVenta)}</span>
        </div>
        <div className="pedido-derecha">
          <Badge className={COLOR_ESTADO[venta.estado]}>{venta.estado}</Badge>
          <span className="pedido-total">
            <span className="coin" aria-hidden="true"></span>
            {formatearOro(venta.total)}
          </span>
        </div>
      </header>

      {/* responsive hace que la tabla se deslice de lado en el
          celular en vez de desbordar la pagina */}
      <Table responsive className="mb-0">
        <thead>
          <tr>
            <th>Objeto</th>
            <th className="num">Cantidad</th>
            <th className="num">Precio</th>
            <th className="num">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {venta.detalles.map((linea) => (
            <tr key={linea.detalleId}>
              <td>{linea.productoNombre}</td>
              <td className="num">{linea.cantidad}</td>
              <td className="num">{formatearOro(linea.precioUnitario)}</td>
              <td className="num">{formatearOro(linea.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </Table>

      <footer className="pedido-pie">
        {contarObjetos(venta.cantidadProductos)}
        {venta.estado === 'ANULADA' && ' · El oro fue devuelto y el stock repuesto'}
      </footer>
    </article>
  )
}

function MisPedidos() {
  const { datos: pedidos, error } = useCarga(() => misPedidos())

  return (
    <>
      <CintaRegion region="comarca" nombre="La Comarca" subtitulo="El libro de cuentas" />

      <Container fluid="xxl" className="px-3 px-lg-4">
        <header className="page-head">
          <p className="eyebrow">Historial</p>
          <h1>Mis pedidos</h1>
          <p className="lede">Todo lo que has comprado en el reino, con el precio del día.</p>
        </header>

        {!pedidos ? (
          <Cargando error={error} />
        ) : pedidos.length === 0 ? (
          <div className="empty-state">
            <p>Todavía no has cerrado ningún pedido.</p>
            <Link className="btn btn-oro" to="/catalogo">Ir al mercado</Link>
          </div>
        ) : (
          <div className="pb-5">
            {/* Los mas nuevos primero: se invierte una copia con
                slice(), para no dar vuelta el arreglo original. */}
            {pedidos.slice().reverse().map((venta) => (
              <Pedido key={venta.ventaId} venta={venta} />
            ))}
          </div>
        )}
      </Container>
    </>
  )
}

export default MisPedidos
