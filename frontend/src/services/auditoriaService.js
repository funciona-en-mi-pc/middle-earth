/* =========================================================
   MIDDLE-EARTH: THE LOST AGE
   auditoriaService.js — El rastro de los cambios
   ---------------------------------------------------------
   DUENO: Javier

   REGLA 10: todo cambio de precio o de estado de un producto
   queda registrado. En la etapa 2 lo registraba este archivo;
   ahora lo hace el backend (AuditoriaService.java) cada vez
   que se edita un producto, como hacia el trigger de Oracle.
   El frontend solo consulta el historial.
   ========================================================= */

import { conFiltros, consultar } from './http.js'

/* Los dos unicos campos auditados, igual que en el
   UPDATE OF precio, estado del trigger. */
export const CAMPOS_AUDITADOS = ['precio', 'estado']

export function listarAuditoria({ productoId, campo } = {}) {
  return consultar(conFiltros('/auditoria', { productoId, campo }))
}
