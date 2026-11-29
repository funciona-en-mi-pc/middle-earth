import { useEffect, useMemo, useState } from 'react'

import { AuthContext } from './AuthContext.js'
import {
  cerrarSesion,
  iniciarSesion,
  renovarSesion,
  sesionGuardada,
} from '../services/authService.js'
import { EVENTO_SESION_VENCIDA } from '../services/http.js'

/* =========================================================
   AuthProvider — quien llena la caja de la sesion
   ---------------------------------------------------------
   Envuelve a toda la aplicacion (ver main.jsx) y mantiene en
   el estado de React quien tiene la sesion abierta.

   POR QUE HACE FALTA, SI YA ESTA EN localStorage
   Porque localStorage no avisa cuando cambia. Si la navbar
   lo leyera directamente, al iniciar sesion seguiria
   mostrando "Iniciar sesion" hasta recargar la pagina. Con
   useState, en cambio, React vuelve a dibujar solo todo lo
   que depende del usuario.

   COMO SOBREVIVE LA SESION A UNA RECARGA (etapa 3)
     1. useState(() => sesionGuardada()...) arranca con el
        usuario que quedo guardado junto al token. La pagina
        se pinta "dentro" al instante, sin parpadeo.
     2. Enseguida, el useEffect le pide al servidor que RENUEVE
        el token. Con eso se comprueba que sigue siendo valido,
        se corre su vencimiento y llegan los datos frescos del
        usuario.
     3. Si el servidor responde 401 (token vencido o cuenta
        dada de baja), http.js borra la sesion y lanza el
        evento sesion-vencida. Aqui se escucha y el usuario
        pasa a null: la pagina vuelve a pedir que inicie sesion.

   Si el servidor no responde (sin red), la sesion NO se
   cierra: se conserva la guardada y se reintenta despues.

   useMemo evita crear un objeto nuevo en cada dibujado. Sin
   el, todos los componentes que usan useAuth se volverian a
   dibujar aunque la sesion no hubiera cambiado.
   ========================================================= */

function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => sesionGuardada()?.usuario ?? null)

  useEffect(() => {
    const alVencer = () => setUsuario(null)
    window.addEventListener(EVENTO_SESION_VENCIDA, alVencer)

    if (sesionGuardada()) {
      renovarSesion().then((intento) => {
        if (intento.ok) setUsuario(intento.usuario)
      })
    }

    return () => window.removeEventListener(EVENTO_SESION_VENCIDA, alVencer)
  }, [])

  const valor = useMemo(() => ({
    usuario,

    /* Devuelve el mismo { ok, error } del service, para que la
       pagina de login decida que mensaje mostrar. Ahora es
       async: la respuesta viene del servidor. */
    async login(email, password) {
      const intento = await iniciarSesion(email, password)
      if (intento.ok) setUsuario(intento.usuario)
      return intento
    },

    logout() {
      cerrarSesion()
      setUsuario(null)
    },
  }), [usuario])

  return (
    <AuthContext.Provider value={valor}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
