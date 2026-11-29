package com.middleearth.tienda.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/* =========================================================
   Tabla USUARIO — todas las personas del reino
   ---------------------------------------------------------
   Une las tablas JUGADOR y MERCADER del script de Oracle. El
   campo `rol` dice que es cada uno:

     CLIENTE ......... el jugador que compra. Usa nivel y raza.
     VENDEDOR ........ mercader que mira productos y pedidos.
     ADMINISTRADOR ... mercader con acceso total.

   password guarda el hash BCrypt, nunca la clave en texto.
   ========================================================= */
@Entity
@Table(name = "USUARIO")
@Getter
@Setter
@NoArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "usuario_id")
    private Long usuarioId;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(nullable = false, unique = true, length = 120)
    private String email;

    @Column(nullable = false, length = 60)
    private String password;

    /* EnumType.STRING guarda el texto ('CLIENTE') y no la
       posicion (2): si manana se agrega un rol, los datos
       viejos no se descuadran. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private Rol rol;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Estado estado = Estado.ACTIVO;

    /* Solo para los clientes. En un mercader quedan en null. */
    private Integer nivel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "raza_id")
    private Raza raza;

    public boolean esCliente() {
        return rol == Rol.CLIENTE;
    }

    public boolean estaActivo() {
        return estado == Estado.ACTIVO;
    }
}
