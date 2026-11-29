package com.middleearth.tienda.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.middleearth.tienda.entity.Raza;

/* JpaRepository ya trae findAll, findById, save y deleteById.
   No hay que escribir ni una consulta SQL. */
public interface RazaRepository extends JpaRepository<Raza, Long> {
}
