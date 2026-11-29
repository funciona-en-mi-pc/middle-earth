package com.middleearth.tienda.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/* Tabla RAZA: Hobbit, Elfo, Enano, Humano, Mago. */
@Entity
@Table(name = "RAZA")
@Getter
@Setter
@NoArgsConstructor
public class Raza {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "raza_id")
    private Long razaId;

    @Column(nullable = false, length = 30)
    private String nombre;
}
