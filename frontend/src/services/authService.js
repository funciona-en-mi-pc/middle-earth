/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   authService.js — Quien entra al reino
   ---------------------------------------------------------
   DUENO: Javier

   En la etapa 2 este archivo buscaba el correo en localStorage
   y comparaba la clave en el navegador. Ahora eso lo hace el
   backend (AuthService.java): aqui solo se le pregunta y se
   guarda su respuesta.

   QUE SE GUARDA EN localStorage
       { token, usuario }
     token ..... el JWT que firma el servidor. Va en cada
                 peticion (ver http.js).
     usuario ... { id, nombre, email, tipo, cargo, nivel,
                 razaId, razaNombre }. Sirve para pintar la
                 pagina al instante al recargar, sin esperar
                 al servidor.

   LA CLAVE YA NO VIVE EN EL NAVEGADOR
   Antes estaba en texto plano en localStorage. Ahora solo
   viaja una vez, en el login, y el servidor guarda su hash
   BCrypt.

   OJO: lo que hay en `usuario` es solo para MOSTRAR. Aunque
   alguien edite su localStorage y se ponga cargo
   ADMINISTRADOR, el backend revisa el token en cada peticion
   y le responde 403.
   ========================================================= */

import { pedir } from './http.js'
import { CLAVE_SESION, borrar, guardar, leer } from './storage.js'

/* La sesion guardada, o null. La lee AuthProvider al arrancar. */
export function sesionGuardada() {
  return leer(CLAVE_SESION)
}

/* Devuelve { ok, usuario } o { ok: false, error }, igual que
   en la etapa 2: la pagina de login no tuvo que cambiar su
   forma de leer la respuesta. */
export async function iniciarSesion(email, password) {
  const respuesta = await pedir('/auth/login', { metodo: 'POST', cuerpo: { email, password } })
  if (!respuesta.ok) return { ok: false, error: respuesta.error }

  guardar(CLAVE_SESION, respuesta.datos)
  return { ok: true, usuario: respuesta.datos.usuario }
}

/* Cambia el token por uno nuevo y trae los datos frescos del
   usuario (por si le subieron el nivel desde el panel). Se
   llama al abrir la pagina con una sesion guardada.
   Si el token ya vencio, el servidor responde 401 y http.js
   borra la sesion y avisa con el evento. */
export async function renovarSesion() {
  const respuesta = await pedir('/auth/renovar', { metodo: 'POST' })
  if (!respuesta.ok) return { ok: false, error: respuesta.error }

  guardar(CLAVE_SESION, respuesta.datos)
  return { ok: true, usuario: respuesta.datos.usuario }
}

/* No hace falta avisarle al servidor: no guarda sesiones.
   Sin el token, el navegador simplemente deja de estar dentro. */
export function cerrarSesion() {
  borrar(CLAVE_SESION)
}
