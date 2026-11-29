import { Route, Routes } from 'react-router-dom'

import RutaProtegida from './components/RutaProtegida.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import TiendaLayout from './layouts/TiendaLayout.jsx'

import Carrito from './pages/Carrito.jsx'
import Catalogo from './pages/Catalogo.jsx'
import Categorias from './pages/Categorias.jsx'
import Checkout from './pages/Checkout.jsx'
import CompraExitosa from './pages/CompraExitosa.jsx'
import CompraFallida from './pages/CompraFallida.jsx'
import DetalleProducto from './pages/DetalleProducto.jsx'
import Inicio from './pages/Inicio.jsx'
import Login from './pages/Login.jsx'
import MisPedidos from './pages/MisPedidos.jsx'
import NoEncontrado from './pages/NoEncontrado.jsx'
import Ofertas from './pages/Ofertas.jsx'
import Perfil from './pages/Perfil.jsx'
import Registro from './pages/Registro.jsx'

import AdminAuditoria from './pages/admin/AdminAuditoria.jsx'
import AdminJugadores from './pages/admin/AdminJugadores.jsx'
import AdminMercaderes from './pages/admin/AdminMercaderes.jsx'
import AdminMovimientos from './pages/admin/AdminMovimientos.jsx'
import AdminPedidos from './pages/admin/AdminPedidos.jsx'
import AdminProductos from './pages/admin/AdminProductos.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'

/* =========================================================
   App — el mapa de la aplicacion
   ---------------------------------------------------------
   ARCHIVO COMPARTIDO: solo se toca en las reuniones de hito.
   Todas las rutas y todas las paginas ya estan creadas, asi
   cada uno rellena su archivo sin pasar por aqui.

   COMO SE LEE
     <Routes> ......... la lista de rutas. Solo una gana.
     <Route element>... una ruta sin `path` que solo aporta
                        marco: las de dentro se dibujan en su
                        <Outlet />. Asi todas las paginas de la
                        tienda comparten navbar y footer.
     path="/admin" .... las rutas de dentro son relativas:
                        "productos" es /admin/productos.
     index ............ la pagina de /admin exacto.
     :id .............. parte variable de la URL. La pagina la
                        lee con useParams().
     path="*" ......... comodin: si ninguna ruta calzo, el 404.
                        Va al final, porque gana la primera
                        que coincide.

   EL FLUJO DE COMPRA (Anexo 1)
     /carrito -> /checkout -> /compra-exitosa/:ventaId
                           \-> /compra-fallida
   Las tres van dentro de RutaProtegida tipo="JUGADOR":
   la boleta de una venta no la mira cualquiera.

   RUTAS PROTEGIDAS (tarea #27)
   <RutaProtegida> no lleva `path`: solo pone un portero
   delante de las rutas que tiene dentro. Asi una linea
   protege un grupo entero.

     sin tipo ........... hace falta sesion
     tipo="JUGADOR" ..... carrito y pedidos: solo compran los
                          jugadores (VENTA.jugador_id NOT NULL)
     tipo="MERCADER" .... el panel entero
     cargo="ADMINISTRADOR"  lo que el VENDEDOR no puede ver:
                          movimientos, auditoria, jugadores y
                          mercaderes (Anexo 1, etapa 3)
   ========================================================= */

function App() {
  return (
    <Routes>

      {/* --- Tienda --- */}
      <Route element={<TiendaLayout />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/catalogo" element={<Catalogo />} />
        <Route path="/categorias" element={<Categorias />} />
        <Route path="/ofertas" element={<Ofertas />} />
        <Route path="/productos/:id" element={<DetalleProducto />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />

        {/* Hace falta tener sesion */}
        <Route element={<RutaProtegida />}>
          <Route path="/perfil" element={<Perfil />} />
        </Route>

        {/* Solo los jugadores compran */}
        <Route element={<RutaProtegida tipo="JUGADOR" />}>
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/compra-exitosa/:ventaId" element={<CompraExitosa />} />
          <Route path="/compra-fallida" element={<CompraFallida />} />
          <Route path="/mis-pedidos" element={<MisPedidos />} />
        </Route>

        <Route path="*" element={<NoEncontrado />} />
      </Route>

      {/* --- Panel de administracion --- */}
      <Route element={<RutaProtegida tipo="MERCADER" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="productos" element={<AdminProductos />} />
          <Route path="pedidos" element={<AdminPedidos />} />

          {/* Solo el ADMINISTRADOR */}
          <Route element={<RutaProtegida tipo="MERCADER" cargo="ADMINISTRADOR" />}>
            <Route path="movimientos" element={<AdminMovimientos />} />
            <Route path="auditoria" element={<AdminAuditoria />} />
            <Route path="jugadores" element={<AdminJugadores />} />
            <Route path="mercaderes" element={<AdminMercaderes />} />
          </Route>
        </Route>
      </Route>

    </Routes>
  )
}

export default App
