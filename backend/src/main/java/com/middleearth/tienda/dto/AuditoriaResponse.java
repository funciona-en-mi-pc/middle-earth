package com.middleearth.tienda.dto;

import java.time.Instant;

import com.middleearth.tienda.entity.AuditoriaProducto;

public record AuditoriaResponse(
        Long auditoriaId,
        Long productoId,
        String productoNombre,
        Instant fechaCambio,
        String usuarioBd,
        String campoModificado,
        String valorAnterior,
        String valorNuevo) {

    public static AuditoriaResponse de(AuditoriaProducto a) {
        return new AuditoriaResponse(a.getAuditoriaId(), a.getProducto().getProductoId(),
                a.getProducto().getNombre(), a.getFechaCambio(), a.getUsuarioBd(),
                a.getCampoModificado(), a.getValorAnterior(), a.getValorNuevo());
    }
}
