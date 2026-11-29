package com.middleearth.tienda.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.middleearth.tienda.entity.DetalleVenta;

public interface DetalleVentaRepository extends JpaRepository<DetalleVenta, Long> {

    /* Regla 9: un producto que ya se vendio no se borra. */
    boolean existsByProductoProductoId(Long productoId);
}
