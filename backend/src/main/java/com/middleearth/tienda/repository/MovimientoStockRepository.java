package com.middleearth.tienda.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.middleearth.tienda.entity.MovimientoStock;

public interface MovimientoStockRepository extends JpaRepository<MovimientoStock, Long> {

    List<MovimientoStock> findAllByOrderByMovimientoIdAsc();

    boolean existsByProductoProductoId(Long productoId);
}
