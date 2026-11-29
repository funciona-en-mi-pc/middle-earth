package com.middleearth.tienda.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/* =========================================================
   Tabla VENTA — equivale a BOLETA en el modelo del Anexo
   ---------------------------------------------------------
   LA VENTA ABIERTA ES EL CARRITO
   No hay una tabla de carrito: mientras la venta esta ABIERTA
   se le agregan productos, y al pagar pasa a CONFIRMADA. Asi
   hay una sola verdad y el historial cuadra solo.

   Siempre compra un jugador (rol CLIENTE) y siempre atiende
   un mercader: las dos columnas son NOT NULL.
   ========================================================= */
@Entity
@Table(name = "VENTA")
@Getter
@Setter
@NoArgsConstructor
public class Venta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "venta_id")
    private Long ventaId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "jugador_id", nullable = false)
    private Usuario jugador;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mercader_id", nullable = false)
    private Usuario mercader;

    @Column(name = "fecha_venta", nullable = false)
    private Instant fechaVenta = Instant.now();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private EstadoVenta estado = EstadoVenta.ABIERTA;

    /* Las lineas de la venta. cascade = ALL: al guardar la venta
       se guardan tambien sus lineas nuevas. */
    @OneToMany(mappedBy = "venta", cascade = CascadeType.ALL)
    @OrderBy("detalleId ASC")
    private List<DetalleVenta> detalles = new ArrayList<>();

    /* Como FN_TOTAL_VENTA del SQL: una venta sin lineas vale 0. */
    public int getTotal() {
        return detalles.stream().mapToInt(DetalleVenta::getSubtotal).sum();
    }

    /* Como FN_CANTIDAD_PRODUCTOS: las unidades, no las lineas. */
    public int getCantidadProductos() {
        return detalles.stream().mapToInt(DetalleVenta::getCantidad).sum();
    }
}
