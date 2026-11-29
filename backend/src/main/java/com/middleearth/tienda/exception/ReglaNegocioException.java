package com.middleearth.tienda.exception;

/* Una regla del negocio dijo que no: stock insuficiente, nivel
   insuficiente, venta ya cerrada... Es lo que en Oracle era
   RAISE_APPLICATION_ERROR(-200xx, 'mensaje').
   El mensaje llega tal cual al frontend. HTTP 409 (Conflict). */
public class ReglaNegocioException extends RuntimeException {

    public ReglaNegocioException(String mensaje) {
        super(mensaje);
    }
}
