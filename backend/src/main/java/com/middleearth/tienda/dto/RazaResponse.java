package com.middleearth.tienda.dto;

import com.middleearth.tienda.entity.Raza;

public record RazaResponse(Long razaId, String nombre) {

    public static RazaResponse de(Raza r) {
        return new RazaResponse(r.getRazaId(), r.getNombre());
    }
}
