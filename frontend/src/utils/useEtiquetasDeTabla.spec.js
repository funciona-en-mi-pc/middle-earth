import { etiquetarTablas } from './useEtiquetasDeTabla.js'

/* Cada celda recibe el titulo de su columna; las celdas que
   ocupan varias columnas (mensajes de "sin datos") no. */

describe('etiquetarTablas', () => {
  it('copia el titulo de cada columna a sus celdas', () => {
    const raiz = document.createElement('div')
    raiz.innerHTML = `
      <table>
        <thead><tr><th>Objeto</th><th>Precio</th></tr></thead>
        <tbody>
          <tr><td>Lembas</td><td>60 oro</td></tr>
          <tr><td colspan="2">Sin movimientos</td></tr>
        </tbody>
      </table>`

    etiquetarTablas(raiz)

    const celdas = raiz.querySelectorAll('td')
    expect(celdas[0].dataset.etiqueta).toBe('Objeto')
    expect(celdas[1].dataset.etiqueta).toBe('Precio')
    expect(celdas[2].dataset.etiqueta).toBeUndefined()
  })
})
