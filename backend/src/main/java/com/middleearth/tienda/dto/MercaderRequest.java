package com.middleearth.tienda.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/* Alta de un mercader. El cargo es su rol en el sistema. */
public record MercaderRequest(
        @NotBlank(message = "El nombre es obligatorio.")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres.")
        String nombre,

        @NotBlank(message = "El correo es obligatorio.")
        @Email(message = "Escribe un correo válido, por ejemplo aragorn@gondor.me")
        @Size(max = 120, message = "El correo no puede superar los 120 caracteres.")
        String email,

        @NotBlank(message = "El cargo es obligatorio.")
        @Pattern(regexp = "ADMINISTRADOR|VENDEDOR", message = "Cargo inexistente.")
        String cargo,

        @NotBlank(message = "La contraseña es obligatoria.")
        @Size(min = 4, max = 10, message = "La contraseña debe tener entre 4 y 10 caracteres.")
        String password) {
}
