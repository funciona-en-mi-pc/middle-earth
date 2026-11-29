import Alert from 'react-bootstrap/Alert'

/* =========================================================
   Cargando — lo que se ve mientras llegan los datos
   ---------------------------------------------------------
   Va en el lugar de la lista o la tabla mientras useCarga
   espera al servidor. Si la peticion fallo, muestra el motivo
   en vez de quedarse "cargando" para siempre.

   role="status" hace que un lector de pantalla anuncie el
   aviso sin que el usuario tenga que buscarlo.
   ========================================================= */

function Cargando({ error }) {
  if (error) return <Alert variant="danger">{error}</Alert>

  return <p className="empty-state" role="status">Cargando...</p>
}

export default Cargando
