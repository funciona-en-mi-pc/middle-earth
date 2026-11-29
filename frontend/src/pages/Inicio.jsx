import Col from 'react-bootstrap/Col'
import Container from 'react-bootstrap/Container'
import Row from 'react-bootstrap/Row'
import { Link } from 'react-router-dom'

import portada from '../assets/img/portada.jpg'
import Cargando from '../components/Cargando.jsx'
import CintaRegion from '../components/CintaRegion.jsx'
import ProductoCard from '../components/ProductoCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { imagenCategoria, listarCategorias, productosDestacados } from '../services/productoService.js'
import { listarRazas } from '../services/jugadorService.js'
import { imagenRaza, lemaRaza } from '../utils/razas.js'
import { useCarga } from '../utils/useCarga.js'
import '../styles/tienda.css'

/* =========================================================
   Inicio — la portada de la tienda
   ---------------------------------------------------------
   DUENO: Jose · tarea #15

   Tres partes: la portada, los objetos destacados y las
   cuatro categorias del SQL.

   DISENO RESPONSIVO
   La rejilla de Bootstrap lo resuelve sin media queries:

     <Row xs={1} sm={2} lg={4}>
       1 columna en el celular
       2 en la tablet (desde 576 px)
       4 en el computador (desde 992 px)

   LOS DATOS VIENEN DEL BACKEND (etapa 3)
   useCarga pide los destacados y las categorias al entrar. Las
   dos peticiones salen a la vez con Promise.all: no hay motivo
   para esperar una antes de lanzar la otra. La portada se ve
   de inmediato; las fichas aparecen cuando llega la respuesta.
   ========================================================= */

function Inicio() {
  const { usuario } = useAuth()
  const nivelJugador = usuario?.tipo === 'JUGADOR' ? usuario.nivel : undefined
  const { datos, error } = useCarga(async () => {
    const [destacados, categorias] = await Promise.all([productosDestacados(4), listarCategorias()])
    return { destacados, categorias }
  })
  const { destacados = [], categorias = [] } = datos ?? {}
  /* Aparte: si las razas fallan, la portada sigue igual */
  const { datos: razas } = useCarga(() => (usuario ? Promise.resolve([]) : listarRazas()), [usuario?.id])

  return (
    <>
      <CintaRegion region="rivendel" nombre="Rivendel" subtitulo="El último hogar acogedor" />

      {/* --- Portada ---
          La ilustracion ocupa todo el ancho y el texto va encima,
          sobre un degradado que lo deja leer. Es el unico momento
          animado de la pagina: la luz del roseton se enciende. */}
      <section className="heroe">
        <img
          className="heroe-fondo"
          src={portada}
          alt="Vitral del gran mercado bajo la montaña, con armas, armaduras y pociones a la venta"
        />
        <div className="heroe-luz" aria-hidden="true"></div>
        <Container fluid="xxl" className="px-3 px-lg-4">
          <div className="heroe-texto">
            <p className="eyebrow">Middle Earth · The Lost Age</p>
            <h1>El mercado de los héroes</h1>
            <p className="lede">
              Armas forjadas bajo la montaña, armaduras de mithril, pociones élficas
              y báculos que guardan el fuego de los Istari. Todo lo que un héroe
              necesita antes de partir.
            </p>
            <div className="btn-row">
              <Link className="btn btn-oro" to="/catalogo">Entrar al mercado</Link>
              {!usuario && <Link className="btn btn-linea" to="/registro">Crear mi héroe</Link>}
            </div>
          </div>
        </Container>
      </section>

      {/* --- Objetos destacados --- */}
      <Container fluid="xxl" className="px-3 px-lg-4">
        <section className="section">
          <p className="eyebrow">Del taller del herrero</p>
          <h2>Objetos destacados</h2>

          {!datos && <Cargando error={error} />}

          <Row xs={1} sm={2} lg={4} className="g-4 mt-1">
            {destacados.map((producto) => (
              <Col key={producto.productoId}>
                <ProductoCard producto={producto} nivelJugador={nivelJugador} />
              </Col>
            ))}
          </Row>

          <div className="btn-row">
            <Link className="btn btn-linea" to="/catalogo">Ver los ocho objetos</Link>
          </div>
        </section>
      </Container>

      {/* --- Las razas: solo para quien todavia no tiene heroe ---
          Cada carta lleva al registro con esa raza ya elegida. */}
      {!usuario && razas?.length > 0 && (
        <Container fluid="xxl" className="px-3 px-lg-4">
          <section className="section">
            <p className="eyebrow">Elige tu linaje</p>
            <h2>Cinco pueblos, un mismo camino</h2>
            <div className="razas-inicio">
              {razas.map((raza) => (
                <Link key={raza.razaId} className="raza-carta" to={`/registro?raza=${raza.razaId}`}>
                  <img src={imagenRaza(raza.razaId)} alt="" loading="lazy" />
                  <span className="raza-nombre">
                    {raza.nombre}
                    <small>{lemaRaza(raza.razaId)}</small>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </Container>
      )}

      {/* --- Categorias --- */}
      <Container fluid="xxl" className="px-3 px-lg-4">
        <section className="section sin-filete">
          <p className="eyebrow">¿Qué buscas?</p>
          <h2>Las cuatro artes</h2>

          <Row xs={1} sm={2} lg={4} className="g-4 mt-1">
            {categorias.map((categoria) => (
              <Col key={categoria.categoriaId}>
                {/* El catalogo lee este parametro de la URL
                    para abrirse ya filtrado. */}
                <Link className="arte" to={`/catalogo?categoria=${categoria.categoriaId}`}>
                  <img src={imagenCategoria(categoria)} alt="" loading="lazy" />
                  <span className="arte-nombre">{categoria.nombre}</span>
                  <span className="arte-ver">Ver todo</span>
                </Link>
              </Col>
            ))}
          </Row>
        </section>
      </Container>
    </>
  )
}

export default Inicio
