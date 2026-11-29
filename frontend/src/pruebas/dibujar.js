import { render, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

import AuthProvider from '../context/AuthProvider.jsx'

/* =========================================================
   dibujar — monta una pagina como si estuviera en la app
   ---------------------------------------------------------
   Casi todas las paginas necesitan lo mismo alrededor: un
   router (usan <Link> y useParams) y la sesion (useAuth). Asi
   cada prueba no repite ese marco.

     dibujar(<Carrito />, { ruta: '/carrito', patron: '/carrito' })

   `destinos` agrega rutas de mentira con un texto, para
   comprobar A DONDE navega la pagina:
     destinos: { '/checkout': 'Estoy en el checkout' }

   <DondeEstoy /> escribe la ruta actual en la pantalla, por si
   la prueba quiere leerla ("ruta: /login?motivo=compra").
   ========================================================= */

function DondeEstoy() {
  const { pathname, search } = useLocation()
  return <p data-testid="donde">{`ruta: ${pathname}${search}`}</p>
}

export function dibujar(elemento, { ruta = '/', patron = '*', destinos = {} } = {}) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <AuthProvider>
        <Routes>
          <Route path={patron} element={elemento} />
          {Object.entries(destinos).map(([camino, texto]) => (
            <Route key={camino} path={camino} element={<p>{texto}</p>} />
          ))}
        </Routes>
        <DondeEstoy />
      </AuthProvider>
    </MemoryRouter>,
  )
}

/* Espera a que `condicion()` sea verdadera (hasta 1 segundo).

   POR QUE NO waitFor(() => expect(...))
   waitFor reintenta mientras su funcion LANCE un error. En
   Jest, expect lanza al fallar; en Jasmine NO: solo anota la
   falla y sigue. Con Jasmine, waitFor creeria que ya se
   cumplio a la primera. Aqui se lanza a mano. */
export function esperarQue(condicion) {
  return waitFor(() => {
    if (!condicion()) throw new Error('Todavía no se cumple la condición')
  })
}
