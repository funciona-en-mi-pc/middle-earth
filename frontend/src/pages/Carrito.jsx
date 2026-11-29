import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Container from 'react-bootstrap/Container'
import Table from 'react-bootstrap/Table'
import { Link } from 'react-router-dom'

import Cargando from '../components/Cargando.jsx'
import CintaRegion from '../components/CintaRegion.jsx'
import { useAuth } from '../context/useAuth.js'
import { miCarrito, vaciarCarrito } from '../services/ventaService.js'
import { contarObjetos, formatearOro } from '../utils/formatos.js'
import { useCarga } from '../utils/useCarga.js'

/* Carrito — DUENO: Jose · tarea #30
   ---------------------------------------------------------
   EL CARRITO ES LA VENTA ABIERTA
   No hay una lista aparte: lo que se ve aqui es la venta en
   estado ABIERTA del jugador, con su DETALLE_VENTA. Igual que
   en la base de datos.

   POR ESO EL STOCK YA ESTA DESCONTADO
   Al agregar un objeto desde el detalle, el backend ya bajo
   el stock y registro la SALIDA (regla 6). Confirmar no
   vuelve a tocarlo: solo cambia el estado a CONFIRMADA. Y
   vaciar el carrito es ANULAR la venta, que devuelve el stock
   y deja una ENTRADA (regla 7).

   Asi nunca hay stock "reservado" sin registrar, que es
   justamente lo que el historial debe poder explicar.

   AQUI YA NO SE CONFIRMA LA VENTA (Anexo 1)
   "Ir a pagar" lleva a /checkout, que pide la direccion y la
   forma de pago y recien ahi confirma. El carrito solo
   muestra y vacia.

   EL CARRITO VIENE DEL BACKEND (etapa 3)
   useCarga lo pide al entrar: llega la venta con sus lineas,
   el nombre de cada objeto y el total ya calculado. Al vaciar
   se llama a recargar(): el servidor responde que ya no hay
   venta abierta y se ve el mensaje de carrito vacio. */

function Carrito() {
  const { usuario } = useAuth()
  const [alerta, setAlerta] = useState(null)

  const esJugador = usuario?.tipo === 'JUGADOR'

  /* Los hooks van siempre arriba, antes de cualquier return:
     por eso la pregunta "es jugador" va dentro de la funcion
     y no rodeando al hook. */
  const { datos: venta, cargando, error, recargar } = useCarga(
    () => (esJugador ? miCarrito() : Promise.resolve(null)),
    [usuario?.id, esJugador],
  )

  /* RutaProtegida ya exige sesion de jugador, pero la pagina
     se defiende sola por si se usa fuera de esa ruta. */
  if (!esJugador) {
    return (
      <>
        <CintaRegion region="comarca" nombre="La Comarca" subtitulo="Donde se cierran los tratos" />
        <Container fluid="xxl" className="px-3 px-lg-4">
          <header className="page-head">
            <h1>Carrito</h1>
          </header>
          <Alert variant="danger">
            Para comprar, <Link to="/login?motivo=compra">inicia sesión</Link> como jugador.
          </Alert>
        </Container>
      </>
    )
  }

  const lineas = venta ? venta.detalles : []

  const vaciar = async () => {
    const intento = await vaciarCarrito()
    if (!intento.ok) {
      setAlerta({ tipo: 'danger', texto: intento.error })
      return
    }
    setAlerta({ tipo: 'success', texto: 'Carrito vaciado. El stock volvió al mercado.' })
    recargar()
  }

  return (
    <>
      <CintaRegion region="comarca" nombre="La Comarca" subtitulo="Donde se cierran los tratos" />

      <Container fluid="xxl" className="px-3 px-lg-4">
        <header className="page-head">
          <p className="eyebrow">Tu zurrón</p>
          <h1>Carrito</h1>
          <p className="lede">Revisa lo que llevas antes de cerrar el trato.</p>
        </header>

        {alerta && <Alert variant={alerta.tipo}>{alerta.texto}</Alert>}

        {cargando || error ? (
          <Cargando error={error} />
        ) : lineas.length === 0 ? (
          <div className="empty-state">
            <p>Tu carrito está vacío.</p>
            <Link className="btn btn-oro" to="/catalogo">Ir al mercado</Link>
          </div>
        ) : (
          <div className="pb-5">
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
                  {lineas.map((linea) => (
                    <tr key={linea.detalleId}>
                      <td>
                        <Link to={`/productos/${linea.productoId}`}>{linea.productoNombre}</Link>
                      </td>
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
                <span className="carrito-items">{contarObjetos(venta.cantidadProductos)}</span>
                <span className="carrito-total">
                  <span className="coin" aria-hidden="true"></span>
                  {formatearOro(venta.total)}
                </span>
              </div>

              <div className="btn-row">
                <Link className="btn btn-oro" to="/checkout">Ir a pagar</Link>
                <Button className="btn-linea" onClick={vaciar}>Vaciar carrito</Button>
                <Link className="btn btn-linea" to="/catalogo">Seguir comprando</Link>
              </div>
            </div>
          </div>
        )}
      </Container>
    </>
  )
}

export default Carrito
