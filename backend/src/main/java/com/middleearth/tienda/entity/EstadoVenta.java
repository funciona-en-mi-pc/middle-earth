package com.middleearth.tienda.entity;

/* El ciclo de una venta (regla 4):
     ABIERTA ...... es el carrito: se le pueden agregar productos
     CONFIRMADA ... pagada; ya no cambia
     ANULADA ...... se devolvio el stock */
public enum EstadoVenta {
    ABIERTA,
    CONFIRMADA,
    ANULADA
}
