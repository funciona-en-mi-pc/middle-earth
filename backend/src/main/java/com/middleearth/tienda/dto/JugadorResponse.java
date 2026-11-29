package com.middleearth.tienda.dto;

import com.middleearth.tienda.entity.Usuario;

/* Un jugador, como lo ve el panel. cantidadVentas viene calculado
   para que la tabla no tenga que pedir las ventas una por una. */
public record JugadorResponse(
        Long jugadorId,
        Long razaId,
        String razaNombre,
        String nombre,
        Integer nivel,
        String email,
        String estado,
        long cantidadVentas) {

    public static JugadorResponse de(Usuario u, long cantidadVentas) {
        return new JugadorResponse(
                u.getUsuarioId(),
                u.getRaza() != null ? u.getRaza().getRazaId() : null,
                u.getRaza() != null ? u.getRaza().getNombre() : "Sin raza",
                u.getNombre(),
                u.getNivel(),
                u.getEmail(),
                u.getEstado().name(),
                cantidadVentas);
    }
}
