package com.middleearth.tienda.dto;

/* Lo que devuelve el login: el token JWT y quien entro. */
public record AuthResponse(String token, UsuarioSesion usuario) {
}
