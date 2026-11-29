package com.middleearth.tienda.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.middleearth.tienda.entity.Categoria;

public interface CategoriaRepository extends JpaRepository<Categoria, Long> {
}
