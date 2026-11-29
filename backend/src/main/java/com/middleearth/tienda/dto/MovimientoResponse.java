package com.middleearth.tienda.dto;

import java.time.Instant;

import com.middleearth.tienda.entity.MovimientoStock;

public record MovimientoResponse(
        Long movimientoId,
        Long productoId,
        String productoNombre,
        Instant fechaMovimiento,
        String tipoMovimiento,
        Integer cantidad,
        Long ventaId,
        String observacion) {

    public static MovimientoResponse de(MovimientoStock m) {
        return new MovimientoResponse(m.getMovimientoId(), m.getProducto().getProductoId(),
                m.getProducto().getNombre(), m.getFechaMovimiento(), m.getTipoMovimiento().name(),
                m.getCantidad(), m.getVenta() != null ? m.getVenta().getVentaId() : null,
                m.getObservacion());
    }
}
