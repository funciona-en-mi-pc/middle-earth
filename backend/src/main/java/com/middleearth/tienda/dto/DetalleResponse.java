package com.middleearth.tienda.dto;

import com.middleearth.tienda.entity.DetalleVenta;

/* Una linea de la venta. productoNombre viene incluido para que
   el carrito y la boleta no pidan cada producto por separado. */
public record DetalleResponse(
        Long detalleId,
        Long productoId,
        String productoNombre,
        Integer cantidad,
        Integer precioUnitario,
        Integer subtotal) {

    public static DetalleResponse de(DetalleVenta d) {
        return new DetalleResponse(d.getDetalleId(), d.getProducto().getProductoId(),
                d.getProducto().getNombre(), d.getCantidad(), d.getPrecioUnitario(), d.getSubtotal());
    }
}
