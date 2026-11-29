package com.middleearth.tienda.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/* Edicion de un producto. Solo se cambia lo que llega.
   A PROPOSITO NO TIENE `stock`: el stock solo lo mueve el
   inventario (ventas, anulaciones y reposiciones), para que
   cada cambio deje su fila en MOVIMIENTO_STOCK. */
public record ProductoUpdateRequest(
        @Size(min = 1, max = 100, message = "El nombre debe tener entre 1 y 100 caracteres.")
        String nombre,

        Long categoriaId,

        @Min(value = 1, message = "El precio debe ser mayor que cero.")
        Integer precio,

        @Min(value = 1, message = "El nivel requerido debe ser un entero mayor que cero.")
        Integer nivelRequerido,

        @Pattern(regexp = "ACTIVO|INACTIVO", message = "El estado debe ser ACTIVO o INACTIVO.")
        String estado) {
}
