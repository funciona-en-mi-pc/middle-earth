import { useRef, useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Col from 'react-bootstrap/Col'
import Container from 'react-bootstrap/Container'
import Form from 'react-bootstrap/Form'
import Row from 'react-bootstrap/Row'
import { Link, useParams } from 'react-router-dom'

import Cargando from '../components/Cargando.jsx'
import CintaRegion from '../components/CintaRegion.jsx'
import { useAuth } from '../context/useAuth.js'
import { obtenerProducto, rutaImagen } from '../services/productoService.js'
import { agregarAlCarrito } from '../services/ventaService.js'
import { formatearOro } from '../utils/formatos.js'
import { useCarga } from '../utils/useCarga.js'
import { volarAlCarrito } from '../utils/volarAlCarrito.js'

/* Detalle del objeto — DUENO: Jose · tarea #21
   ---------------------------------------------------------
   La ficha completa de un producto y el boton de comprar.

   DE DONDE SALE EL PRODUCTO
   useParams lee el :id de la ruta /productos/:id, y useCarga
   le pide ese producto al backend. Si cambia el id (se navega
   de un objeto a otro), se vuelve a pedir.

   LAS TRES RAZONES POR LAS QUE NO SE PUEDE COMPRAR
     no hay sesion ....... se invita a entrar
     falta nivel ......... regla 3 del SQL
     no queda stock ...... regla 2 del SQL
   Las tres se avisan ANTES de pulsar el boton, pero igual se
   vuelven a comprobar en el backend: la pagina no es quien
   manda, solo adelanta el mensaje.

   DESPUES DE COMPRAR SE PIDE DE NUEVO
   El stock lo bajo el servidor. recargar() vuelve a pedir el
   producto, y la pantalla muestra las unidades que de verdad
   quedan. */

function DetalleProducto() {
  const { id } = useParams()
  const { usuario } = useAuth()

  const [cantidad, setCantidad] = useState(1)
  const [alerta, setAlerta] = useState(null)
  const imagenRef = useRef(null)

  const { datos: producto, cargando, error, recargar } = useCarga(() => obtenerProducto(id), [id])

  if (cargando || error) {
    return (
      <Container fluid="xxl" className="px-3 px-lg-4 py-5">
        <Cargando error={error} />
      </Container>
    )
  }

  if (!producto) {
    return (
      <>
        <CintaRegion region="erebor" nombre="Erebor" subtitulo="La forja de los enanos" />
        <Container fluid="xxl" className="px-3 px-lg-4">
          <header className="page-head">
            <h1>Objeto no encontrado</h1>
            <p className="lede">Ese objeto no existe en el mercado del reino.</p>
          </header>
          <Link className="btn btn-linea" to="/catalogo">Volver al mercado</Link>
        </Container>
      </>
    )
  }

  const esJugador = usuario?.tipo === 'JUGADOR'
  const sinNivel = esJugador && usuario.nivel < producto.nivelRequerido
  const agotado = producto.stock <= 0
  const puedeComprar = esJugador && !sinNivel && !agotado

  const comprar = async () => {
    /* El carrito es la venta ABIERTA del jugador: si no tiene
       una, el backend la abre. */
    const intento = await agregarAlCarrito(producto.productoId, cantidad)
    if (!intento.ok) {
      setAlerta({ tipo: 'danger', texto: intento.error })
      return
    }

    volarAlCarrito(imagenRef.current)
    setAlerta({ tipo: 'success', texto: `${producto.nombre} agregado al carrito.` })
    setCantidad(1)
    recargar()
  }

  return (
    <>
      <CintaRegion region="erebor" nombre="Erebor" subtitulo="La forja de los enanos" />

      <Container fluid="xxl" className="px-3 px-lg-4">
        <p className="migas">
          <Link to="/catalogo">Mercado</Link> · {producto.categoriaNombre}
        </p>

        <Row className="g-4 g-lg-5 detalle">
          <Col lg={6}>
            <div className="detalle-marco">
              <img ref={imagenRef} src={rutaImagen(producto)} alt={producto.nombre} />
            </div>
          </Col>

          <Col lg={6}>
            <p className="eyebrow">{producto.categoriaNombre}</p>
            <h1>{producto.nombre}</h1>

            <p className="detalle-precio">
              <span className="coin" aria-hidden="true"></span>
              {formatearOro(producto.precio)}
            </p>

            <dl className="detalle-datos">
              <div>
                <dt>Nivel requerido</dt>
                <dd>{producto.nivelRequerido}</dd>
              </div>
              <div>
                <dt>Unidades disponibles</dt>
                {/* El stock que se muestra es el RESTANTE, no el
                    de fabrica: lo que ya se vendio esta descontado. */}
                <dd>{agotado ? 'Agotado' : producto.stock}</dd>
              </div>
              <div>
                <dt>Estado</dt>
                <dd>{producto.estado}</dd>
              </div>
            </dl>

            {alerta && <Alert variant={alerta.tipo}>{alerta.texto}</Alert>}

            {!usuario && (
              <Alert variant="danger">
                Para comprar, <Link className="alert-link" to="/login?motivo=compra">inicia sesión</Link>.
              </Alert>
            )}

            {usuario && !esJugador && (
              <Alert variant="danger">
                Los mercaderes no compran en la tienda, solo atienden.
              </Alert>
            )}

            {/* Cuanto le falta, de un vistazo: la barra llega hasta
                donde esta el jugador y la meta es el nivel del objeto. */}
            {sinNivel && (
              <div className="medidor-nivel">
                <p className="mb-2">
                  Nivel insuficiente. Tu nivel es {usuario.nivel} y este objeto pide{' '}
                  {producto.nivelRequerido}.
                </p>
                <div
                  className="barra-nivel"
                  role="progressbar"
                  aria-label={`Tu nivel ${usuario.nivel} de ${producto.nivelRequerido}`}
                  aria-valuemin={1}
                  aria-valuemax={producto.nivelRequerido}
                  aria-valuenow={usuario.nivel}
                >
                  <span style={{ width: `${(usuario.nivel / producto.nivelRequerido) * 100}%` }} />
                </div>
                <p className="medidor-falta">
                  Te faltan {producto.nivelRequerido - usuario.nivel} niveles
                </p>
              </div>
            )}

            {agotado && <Alert variant="danger">No quedan unidades de este objeto.</Alert>}

            <div className="btn-row">
              <Form.Select
                className="detalle-cantidad"
                aria-label="Cantidad"
                value={cantidad}
                onChange={(evento) => setCantidad(Number(evento.target.value))}
                disabled={!puedeComprar}
              >
                {/* Como maximo, lo que queda en stock */}
                {Array.from({ length: Math.min(producto.stock, 10) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </Form.Select>

              <Button className="btn-oro" onClick={comprar} disabled={!puedeComprar}>
                Agregar al carrito
              </Button>

              <Link className="btn btn-linea" to="/catalogo">Volver al mercado</Link>
            </div>
          </Col>
        </Row>
      </Container>
    </>
  )
}

export default DetalleProducto
