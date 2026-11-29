package com.middleearth.tienda.exception;

/* Lo que se pidio no existe: "Producto inexistente.". HTTP 404. */
public class RecursoNoEncontradoException extends RuntimeException {

    public RecursoNoEncontradoException(String mensaje) {
        super(mensaje);
    }
}
