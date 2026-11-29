package com.middleearth.tienda.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/* Alta de un jugador (el registro publico). Los limites son los
   mismos de utils/validaciones.js en el frontend: el frontend
   valida para avisar rapido, el backend valida porque es quien
   manda. Nace siempre en nivel 1 y ACTIVO. */
public record JugadorRequest(
        @NotBlank(message = "El nombre es obligatorio.")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres.")
        String nombre,

        @NotBlank(message = "El correo es obligatorio.")
        @Email(message = "Escribe un correo válido, por ejemplo aragorn@gondor.me")
        @Size(max = 120, message = "El correo no puede superar los 120 caracteres.")
        String email,

        @NotNull(message = "La raza es obligatoria.")
        Long razaId,

        @NotBlank(message = "La contraseña es obligatoria.")
        @Size(min = 4, max = 10, message = "La contraseña debe tener entre 4 y 10 caracteres.")
        String password) {
}
