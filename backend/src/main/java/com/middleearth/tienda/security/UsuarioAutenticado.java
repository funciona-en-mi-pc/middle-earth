package com.middleearth.tienda.security;

import com.middleearth.tienda.entity.Rol;

/* Quien hace la peticion, segun su token. Es lo que los
   controladores reciben con @AuthenticationPrincipal. */
public record UsuarioAutenticado(Long id, String email, Rol rol) {

    public boolean esCliente() {
        return rol == Rol.CLIENTE;
    }
}
