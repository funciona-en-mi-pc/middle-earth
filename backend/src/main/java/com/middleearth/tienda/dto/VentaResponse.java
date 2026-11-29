package com.middleearth.tienda.dto;

import java.time.Instant;
import java.util.List;

import com.middleearth.tienda.entity.Venta;

/* Una venta completa: cabecera, lineas y totales ya calculados.
   total y cantidadProductos son FN_TOTAL_VENTA y
   FN_CANTIDAD_PRODUCTOS del script de Oracle. */
public record VentaResponse(
        Long ventaId,
        Long jugadorId,
        String jugadorNombre,
        Long mercaderId,
        String mercaderNombre,
        Instant fechaVenta,
        String estado,
        Integer total,
        Integer cantidadProductos,
        List<DetalleResponse> detalles) {

    public static VentaResponse de(Venta v) {
        return new VentaResponse(
                v.getVentaId(),
                v.getJugador().getUsuarioId(),
                v.getJugador().getNombre(),
                v.getMercader().getUsuarioId(),
                v.getMercader().getNombre(),
                v.getFechaVenta(),
                v.getEstado().name(),
                v.getTotal(),
                v.getCantidadProductos(),
                v.getDetalles().stream().map(DetalleResponse::de).toList());
    }
}
