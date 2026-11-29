package com.middleearth.tienda.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.middleearth.tienda.entity.EstadoVenta;
import com.middleearth.tienda.entity.Venta;

public interface VentaRepository extends JpaRepository<Venta, Long> {

    List<Venta> findAllByOrderByVentaIdAsc();

    List<Venta> findByEstadoOrderByVentaIdAsc(EstadoVenta estado);

    /* El carrito: la venta ABIERTA del jugador, si tiene una. */
    Optional<Venta> findFirstByJugadorUsuarioIdAndEstado(Long jugadorId, EstadoVenta estado);

    /* Mis pedidos: todo menos el carrito que aun esta abierto. */
    List<Venta> findByJugadorUsuarioIdAndEstadoNotOrderByVentaIdAsc(Long jugadorId, EstadoVenta estado);

    /* Regla 9: con ventas no se borra, se inactiva. */
    long countByJugadorUsuarioId(Long jugadorId);

    long countByMercaderUsuarioId(Long mercaderId);
}
