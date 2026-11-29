package com.middleearth.tienda.dto;

import com.middleearth.tienda.entity.Usuario;

/* El usuario con la sesion abierta, tal como lo usa el frontend
   desde la etapa 2 (ver CONTRATO.md):

     tipo .... 'JUGADOR' si el rol es CLIENTE, 'MERCADER' si no
     cargo ... el rol del mercader (ADMINISTRADOR o VENDEDOR)
     nivel y raza solo vienen si es jugador

   Nunca incluye la contrasena. */
public record UsuarioSesion(
        Long id,
        String nombre,
        String email,
        String tipo,
        String cargo,
        Integer nivel,
        Long razaId,
        String razaNombre) {

    public static UsuarioSesion de(Usuario u) {
        if (u.esCliente()) {
            return new UsuarioSesion(u.getUsuarioId(), u.getNombre(), u.getEmail(), "JUGADOR", null,
                    u.getNivel(),
                    u.getRaza() != null ? u.getRaza().getRazaId() : null,
                    u.getRaza() != null ? u.getRaza().getNombre() : null);
        }
        return new UsuarioSesion(u.getUsuarioId(), u.getNombre(), u.getEmail(), "MERCADER",
                u.getRol().name(), null, null, null);
    }
}
