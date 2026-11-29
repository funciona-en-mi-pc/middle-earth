package com.middleearth.tienda.dto;

import com.middleearth.tienda.entity.Usuario;

public record MercaderResponse(
        Long mercaderId,
        String nombre,
        String cargo,
        String email,
        String estado,
        long cantidadVentas) {

    public static MercaderResponse de(Usuario u, long cantidadVentas) {
        return new MercaderResponse(u.getUsuarioId(), u.getNombre(), u.getRol().name(),
                u.getEmail(), u.getEstado().name(), cantidadVentas);
    }
}
