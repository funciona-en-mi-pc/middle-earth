package com.middleearth.tienda.entity;

import java.time.Instant;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

/* Tabla AUDITORIA_PRODUCTO (regla 10): el rastro de cada cambio
   de precio o de estado. En Oracle la llenaba el trigger
   TR_AUDITAR_PRODUCTO; aqui la llena ProductoService.

   @OnDelete: si se borra un producto que nunca se vendio, su
   rastro de auditoria se va con el (ON DELETE CASCADE). */
@Entity
@Table(name = "AUDITORIA_PRODUCTO")
@Getter
@Setter
@NoArgsConstructor
public class AuditoriaProducto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "auditoria_id")
    private Long auditoriaId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Producto producto;

    @Column(name = "fecha_cambio", nullable = false)
    private Instant fechaCambio = Instant.now();

    /* El correo de quien hizo el cambio. En Oracle era USER. */
    @Column(name = "usuario_bd", nullable = false, length = 128)
    private String usuarioBd;

    @Column(name = "campo_modificado", nullable = false, length = 30)
    private String campoModificado;

    @Column(name = "valor_anterior", length = 100)
    private String valorAnterior;

    @Column(name = "valor_nuevo", length = 100)
    private String valorNuevo;
}
