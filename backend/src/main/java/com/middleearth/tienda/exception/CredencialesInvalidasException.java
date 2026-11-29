package com.middleearth.tienda.exception;

/* El login fallo: correo o clave incorrectos, o cuenta inactiva.
   HTTP 401 (Unauthorized). */
public class CredencialesInvalidasException extends RuntimeException {

    public CredencialesInvalidasException(String mensaje) {
        super(mensaje);
    }
}
