package com.middleearth.tienda.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/* Edicion de un mercader. Solo se cambia lo que llega. */
public record MercaderUpdateRequest(
        @Size(min = 1, max = 100, message = "El nombre debe tener entre 1 y 100 caracteres.")
        String nombre,

        @Email(message = "Escribe un correo válido, por ejemplo aragorn@gondor.me")
        @Size(max = 120, message = "El correo no puede superar los 120 caracteres.")
        String email,

        @Pattern(regexp = "ADMINISTRADOR|VENDEDOR", message = "Cargo inexistente.")
        String cargo,

        @Pattern(regexp = "ACTIVO|INACTIVO", message = "El estado debe ser ACTIVO o INACTIVO.")
        String estado,

        @Pattern(regexp = "^$|^.{4,10}$", message = "La contraseña debe tener entre 4 y 10 caracteres.")
        String password) {
}
