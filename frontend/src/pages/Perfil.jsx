import Col from 'react-bootstrap/Col'
import Container from 'react-bootstrap/Container'
import Row from 'react-bootstrap/Row'
import { Link } from 'react-router-dom'

import CintaRegion from '../components/CintaRegion.jsx'
import { useAuth } from '../context/useAuth.js'
import { misPedidos } from '../services/ventaService.js'
import { imagenRaza, lemaRaza } from '../utils/razas.js'
import { useCarga } from '../utils/useCarga.js'

/* El nivel mas alto del reino (Gandalf). Solo sirve para
   dibujar la barra: el backend no pone tope al nivel. */
const NIVEL_MAXIMO = 50

/* Mi perfil — DUENO: Javier · tarea #25
   ---------------------------------------------------------
   Muestra los datos de quien tiene la sesion abierta. La
   pagina ensena cosas distintas segun el tipo:

     JUGADOR ... raza, nivel y cuanto ha comprado
     MERCADER .. cargo y que puede hacer en el panel

   No hace falta comprobar si hay sesion: de eso se encarga
   RutaProtegida en App.jsx. Aqui `usuario` siempre existe.

   La raza llega con el usuario (razaNombre): el backend la
   resuelve al iniciar sesion y al renovar el token, asi que
   si manana cambia un nombre, la pagina lo muestra solo.

   LOS DOS CONTADORES SALEN DE LOS PEDIDOS
   Se piden una vez con misPedidos() y se cuentan aqui. Un
   mercader no compra: para el no se pide nada. Mientras la
   respuesta no llega se ve una raya en vez de un cero, que
   seria un dato falso. */

function Perfil() {
  const { usuario } = useAuth()
  const esJugador = usuario.tipo === 'JUGADOR'

  const { datos: pedidos } = useCarga(
    () => (esJugador ? misPedidos() : Promise.resolve([])),
    [usuario.id, esJugador],
  )

  /* Como FN_VENTAS_JUGADOR: solo las CONFIRMADAS */
  const confirmadas = pedidos ? pedidos.filter((v) => v.estado === 'CONFIRMADA').length : '—'

  return (
    <>
      <CintaRegion region="minas-tirith" nombre="Minas Tirith" subtitulo="La ciudadela blanca" />

      <Container fluid="xxl" className="px-3 px-lg-4">
        <header className="page-head">
          <p className="eyebrow">{esJugador ? 'Héroe del reino' : 'Personal de la tienda'}</p>
          <h1>{usuario.nombre}</h1>
          <p className="lede">{usuario.email}</p>
        </header>

        {esJugador ? (
          /* La ficha de personaje: el retrato de su raza, el
             nivel con su barra y lo que lleva comprado. */
          <section className="ficha" aria-label="Ficha del héroe">
            <div className="ficha-retrato">
              <img src={imagenRaza(usuario.razaId)} alt="" />
            </div>

            <div className="ficha-datos">
              <p className="ficha-raza">{usuario.razaNombre ?? 'Sin raza'}</p>
              <p className="ficha-lema">{lemaRaza(usuario.razaId)}</p>

              <div className="ficha-nivel">
                <span className="ficha-nivel-n">{usuario.nivel}</span>
                <span className="ficha-nivel-l">Nivel</span>
              </div>
              <div
                className="barra-nivel"
                role="progressbar"
                aria-label={`Nivel ${usuario.nivel} de ${NIVEL_MAXIMO}`}
                aria-valuemin={1}
                aria-valuemax={NIVEL_MAXIMO}
                aria-valuenow={usuario.nivel}
              >
                <span style={{ width: `${Math.min(100, (usuario.nivel / NIVEL_MAXIMO) * 100)}%` }} />
              </div>

              <dl className="ficha-cuentas">
                <div>
                  <dd>{confirmadas}</dd>
                  <dt>Compras confirmadas</dt>
                </div>
                <div>
                  <dd>{pedidos ? pedidos.length : '—'}</dd>
                  <dt>Pedidos en total</dt>
                </div>
              </dl>
            </div>
          </section>
        ) : (
          <Row xs={1} sm={2} lg={4} className="g-4 pb-4">
            <Col>
              <div className="kpi">
                <span className="n">{usuario.cargo}</span>
                <span className="l">Cargo</span>
              </div>
            </Col>
            <Col>
              <div className="kpi">
                {/* Solo el ADMINISTRADOR puede crear, editar y borrar.
                    El VENDEDOR ve productos y pedidos (Anexo 1). */}
                <span className="n">{usuario.cargo === 'ADMINISTRADOR' ? 'Sí' : 'No'}</span>
                <span className="l">Puede administrar</span>
              </div>
            </Col>
          </Row>
        )}

        <div className="btn-row pb-5">
          {esJugador ? (
            <>
              <Link className="btn btn-oro" to="/mis-pedidos">Ver mis pedidos</Link>
              <Link className="btn btn-linea" to="/catalogo">Ir al mercado</Link>
            </>
          ) : (
            <Link className="btn btn-oro" to="/admin">Ir al panel</Link>
          )}
        </div>
      </Container>
    </>
  )
}

export default Perfil
