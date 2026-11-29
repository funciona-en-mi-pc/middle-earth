package com.middleearth.tienda.exception;

import java.time.Instant;

/* La forma de TODOS los errores de la API. El frontend lee
   `mensaje` y lo muestra en la alerta de la pagina. */
public record ErrorResponse(int estado, String mensaje, String ruta, Instant fecha) {

    public ErrorResponse(int estado, String mensaje, String ruta) {
        this(estado, mensaje, ruta, Instant.now());
    }
}
