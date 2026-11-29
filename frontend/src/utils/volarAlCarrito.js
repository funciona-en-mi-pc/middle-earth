/* =========================================================
   volarAlCarrito — la ilustracion del objeto vuela al carrito
   ---------------------------------------------------------
   Se llama al agregar un objeto. Copia la imagen, la pone
   encima de todo en la misma posicion y la lleva, achicandose,
   hasta el boton del carrito de la Navbar. Al terminar la
   copia se borra: la pagina no cambia.

   No hace nada (y devuelve false) cuando:
     - no hay imagen o no hay boton del carrito a la vista
       (en el celular el boton queda dentro del menu cerrado)
     - la persona pidio menos movimiento en su sistema
   ========================================================= */

export function volarAlCarrito(imagen) {
  const carrito = document.querySelector('.btn-carrito')
  if (!imagen || !carrito || typeof imagen.animate !== 'function') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false

  const desde = imagen.getBoundingClientRect()
  const hasta = carrito.getBoundingClientRect()
  if (hasta.width === 0 || desde.width === 0) return false

  const copia = imagen.cloneNode()
  copia.removeAttribute('alt')
  copia.setAttribute('aria-hidden', 'true')
  Object.assign(copia.style, {
    position: 'fixed',
    left: `${desde.left}px`,
    top: `${desde.top}px`,
    width: `${desde.width}px`,
    height: `${desde.height}px`,
    margin: '0',
    objectFit: 'cover',
    borderRadius: '6px',
    pointerEvents: 'none',
    zIndex: '2000',
  })
  document.body.appendChild(copia)

  const dx = hasta.left + hasta.width / 2 - (desde.left + desde.width / 2)
  const dy = hasta.top + hasta.height / 2 - (desde.top + desde.height / 2)
  const vuelo = copia.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(0.45)`, opacity: 0.9, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.06)`, opacity: 0.2 },
    ],
    { duration: 750, easing: 'cubic-bezier(.45,0,.25,1)' },
  )
  vuelo.onfinish = () => copia.remove()
  vuelo.oncancel = () => copia.remove()
  return true
}
