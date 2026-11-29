import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

/* El orden de los estilos importa: Bootstrap primero, los
   nuestros despues, para poder pisar sus valores. Es el mismo
   orden que tenian los <link> en el mockup. */
import 'bootstrap/dist/css/bootstrap.min.css'
import './styles/fuentes.css'
import './styles/styles.css'

import App from './App.jsx'
import AuthProvider from './context/AuthProvider.jsx'

/* En la etapa 2 aqui se sembraban las tablas en localStorage.
   Ya no hace falta: los datos viven en MySQL y los siembra el
   script database/02_datos.sql al crear la base. */

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter habilita las rutas. Tiene que envolver a
        App, porque dentro se usan <Routes> y <NavLink>. */}
    <BrowserRouter>
      {/* AuthProvider deja la sesion disponible para toda la
          aplicacion. Va dentro de BrowserRouter para que las
          paginas puedan usar la sesion y las rutas a la vez. */}
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
