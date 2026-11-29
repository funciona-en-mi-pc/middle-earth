import Col from 'react-bootstrap/Col'
import Container from 'react-bootstrap/Container'
import Row from 'react-bootstrap/Row'
import { Link } from 'react-router-dom'

import { useAuth } from '../context/useAuth.js'

/* =========================================================
   Footer — el pie de la tienda
   ---------------------------------------------------------
   DUENO: Javier (archivo compartido).

   La rejilla de Bootstrap en una linea:
     <Row>  .... una fila
     <Col>  .... una columna
     lg={5} .... ocupa 5 de las 12 columnas DESDE 992 px
   Sin lg, cada Col ocupa el ancho completo. Por eso en el
   celular la marca queda arriba y los enlaces abajo, y en el
   computador quedan lado a lado.

   Cada enlace aparece solo a quien le sirve (Anexo 1: el
   cliente solo accede a la tienda):
     Mis pedidos ...... jugador
     Administracion ... mercader
   ========================================================= */

function Footer() {
  const { usuario } = useAuth()

  return (
    <footer className="site-footer">
      <Container fluid="xxl" className="px-3 px-lg-4">
        <Row className="gy-3 align-items-center">

          <Col lg={5}>
            <span className="foot-marca">Middle Earth</span>
            <span className="foot-nota">The Lost Age · Reino de fantasía épica</span>
          </Col>

          <Col lg={7}>
            <nav className="foot-links">
              <Link to="/">Inicio</Link>
              <Link to="/catalogo">Mercado</Link>
              {usuario?.tipo === 'JUGADOR' && <Link to="/mis-pedidos">Mis pedidos</Link>}
              {usuario?.tipo === 'MERCADER' && <Link to="/admin">Administración</Link>}
            </nav>
          </Col>

        </Row>
      </Container>
    </footer>
  )
}

export default Footer
