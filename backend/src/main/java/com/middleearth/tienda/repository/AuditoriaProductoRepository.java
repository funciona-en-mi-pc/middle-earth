package com.middleearth.tienda.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.middleearth.tienda.entity.AuditoriaProducto;

public interface AuditoriaProductoRepository extends JpaRepository<AuditoriaProducto, Long> {

    List<AuditoriaProducto> findAllByOrderByAuditoriaIdAsc();
}
