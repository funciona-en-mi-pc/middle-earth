package com.middleearth.tienda.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.middleearth.tienda.entity.Producto;

public interface ProductoRepository extends JpaRepository<Producto, Long> {
}
