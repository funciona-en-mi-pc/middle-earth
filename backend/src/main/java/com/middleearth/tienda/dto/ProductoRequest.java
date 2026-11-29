package com.middleearth.tienda.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/* Alta de un producto. No lleva stock: nace en 0 y el stock
   entra por reposicion, para que quede en el historial. */
public record ProductoRequest(
        @NotBlank(message = "El nombre es obligatorio.")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres.")
        String nombre,

        @NotNull(message = "La categoría es obligatoria.")
        Long categoriaId,

        @NotNull(message = "El precio es obligatorio.")
        @Min(value = 1, message = "El precio debe ser mayor que cero.")
        Integer precio,

        @NotNull(message = "El nivel requerido es obligatorio.")
        @Min(value = 1, message = "El nivel requerido debe ser un entero mayor que cero.")
        Integer nivelRequerido) {
}
