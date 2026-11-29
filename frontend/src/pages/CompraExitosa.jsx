import Alert from 'react-bootstrap/Alert'
import Container from 'react-bootstrap/Container'
import Table from 'react-bootstrap/Table'
import { Link, useLocation, useParams } from 'react-router-dom'

import Cargando from '../components/Cargando.jsx'
import CintaRegion from '../components/CintaRegion.jsx'
import { useAuth } from '../context/useAuth.js'
import { rutaImagen } from '../services/productoService.js'
import { obtenerVenta } from '../services/ventaService.js'
import { formatearFecha, formatearOro } from '../utils/formatos.js'
import { useCarga } from '../utils/useCarga.js'

/* Compra exitosa — Anexo 1, vista "PAGO CORRECTO"
   ---------------------------------------------------------
   LA BOLETA
   El Anexo pide un resumen de la compra. Ese resumen se lee
   de la base: la venta y su DETALLE_VENTA, por el ventaId
   que viene en la URL. Por eso aguanta que recarguen la
   pagina o que guarden el enlace.

   LA DIRECCION VIENE DEL ROUTER, NO DE LA BASE
   VENTA no tiene columna de direccion (ver Checkout.jsx), asi
   que los datos de envio llegan en el state del navigate y se
   muestran solo si estan. Si recargan, la boleta sigue ahi y
   lo unico que falta es el domicilio. Es la parte prescindible.

   NO VUELVE A TOCAR EL STOCK
   El stock se descuenta al agregar al carrito y la venta ya
   quedo CONFIRMADA en el checkout. Esta pagina solo lee.

   LA BOLETA ES DE QUIEN LA COMPRO
   RutaProtegida solo exige SER jugador, no ser ESE jugador:
   con el id en la URL, cualquiera podria pedir la compra
   ajena. Desde la etapa 3 eso lo impide el BACKEND: si la
   venta es de otro responde 404, igual que si no existiera.
   La comprobacion de abajo queda como segunda barrera.
   Y solo hay boleta si la venta se confirmo: con el id de un
   carrito abierto, esta pagina diria "pago aceptado" por algo
   que nadie pago. */

function CompraExitosa() {
  const { ventaId } = useParams()
  const { state } = useLocation()
  const { usuario } = useAuth()

  const { datos: venta, cargando, error } = useCarga(() => obtenerVenta(ventaId), [ventaId])
  const envio = state?.envio

  if (cargando || error) {
    return (
      <Container fluid="xxl" className="px-3 px-lg-4 py-5">
        <Cargando error={error} />
      </Container>
    )
  }

  /* El mismo aviso para las tres: que no exista, que sea de
     otro o que no este pagada. Asi no confirmamos que ese id
     exista. */
  const esSuya = venta?.jugadorId === usuario?.id && venta?.estado === 'CONFIRMADA'

  if (!esSuya) {
    return (
      <>
        <CintaRegion region="minas-tirith" nombre="Minas Tirith" subtitulo="La casa del tesoro" />
        <Container fluid="xxl" className="px-3 px-lg-4">
          <header className="page-head"><h1>Compra</h1></header>
          <Alert variant="danger">Esa boleta no existe.</Alert>
          <Link className="btn btn-oro" to="/catalogo">Ir al mercado</Link>
        </Container>
      </>
    )
  }

  return (
    <>
      <CintaRegion region="minas-tirith" nombre="Minas Tirith" subtitulo="El trato está cerrado" />

      <Container fluid="xxl" className="px-3 px-lg-4">
        <header className="page-head">
          <p className="eyebrow">Pago aceptado</p>
          <h1>Compra realizada</h1>
          <p className="lede">
            Tu encargo quedó registrado como <strong>ME-{venta.ventaId}</strong>.
          </p>
        </header>

        {/* El botin: cada objeto comprado cae en su casilla, uno
            tras otro, como al abrir un cofre en un juego. Es la
            unica animacion de la tienda que no pide el usuario;
            con movimiento reducido aparecen quietos. */}
        <ul className="botin" aria-label="Botín obtenido">
          {venta.detalles.map((linea, i) => (
            <li key={linea.detalleId} style={{ '--i': i }}>
              <img src={rutaImagen({ imagen: `${linea.productoId}.jpg` })} alt="" />
              <span className="botin-nombre">{linea.productoNombre}</span>
              <span className="botin-cantidad">×{linea.cantidad}</span>
            </li>
          ))}
        </ul>

        <Alert variant="success">
          El oro cambió de manos. Ya puedes seguir tu camino.
        </Alert>

        {envio && (
          <div className="table-card p-3 mb-4">
            <h2>Entrega</h2>
            <p className="mb-1">{envio.direccion}, {envio.reino}</p>
            <p className="mb-0"><small>{envio.entrega}</small></p>
          </div>
        )}

        <div className="table-card">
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
        </div>

        <div className="carrito-resumen">
          <div>
            <span className="carrito-items">{formatearFecha(venta.fechaVenta)}</span>
            <span className="carrito-total">
              <span className="coin" aria-hidden="true"></span>
              {formatearOro(venta.total)}
            </span>
          </div>

          <div className="btn-row">
            <Link className="btn btn-oro" to="/mis-pedidos">Ver mis pedidos</Link>
            <Link className="btn btn-linea" to="/catalogo">Seguir comprando</Link>
          </div>
        </div>
      </Container>
    </>
  )
}

export default CompraExitosa
