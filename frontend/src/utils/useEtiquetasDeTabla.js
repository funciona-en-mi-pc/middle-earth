import { useEffect } from 'react'

/* =========================================================
   useEtiquetasDeTabla — cada celda sabe de que columna es
   ---------------------------------------------------------
   En el celular las tablas del panel se ven como tarjetas:
   una por fila, con "PRECIO   1.500 oro" en cada renglon. El
   CSS saca ese rotulo de data-etiqueta, y este hook lo copia
   del <th> de la columna a cada <td>.

   Asi no hay que escribir el rotulo a mano en las ocho tablas
   del panel. El MutationObserver vuelve a etiquetar cuando
   llegan filas nuevas (las tablas se llenan desde la API).
   ========================================================= */

export function etiquetarTablas(raiz) {
  raiz.querySelectorAll('table').forEach((tabla) => {
    const titulos = [...tabla.querySelectorAll('thead th')].map((th) => th.textContent.trim())
    tabla.querySelectorAll('tbody tr').forEach((fila) => {
      ;[...fila.children].forEach((celda, i) => {
        if (celda.colSpan > 1 || !titulos[i]) return
        if (celda.dataset.etiqueta !== titulos[i]) celda.dataset.etiqueta = titulos[i]
      })
    })
  })
}

export function useEtiquetasDeTabla(ref) {
  useEffect(() => {
    const raiz = ref.current
    if (!raiz) return undefined
    etiquetarTablas(raiz)
    // Solo vigila filas que entran o salen: cambiar un atributo no lo dispara
    const vigia = new MutationObserver(() => etiquetarTablas(raiz))
    vigia.observe(raiz, { childList: true, subtree: true })
    return () => vigia.disconnect()
  }, [ref])
}
