package com.middleearth.tienda.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.middleearth.tienda.dto.MovimientoResponse;
import com.middleearth.tienda.dto.ProductoResponse;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.MovimientoStock;
import com.middleearth.tienda.entity.Producto;
import com.middleearth.tienda.entity.TipoMovimiento;
import com.middleearth.tienda.entity.Venta;
import com.middleearth.tienda.exception.RecursoNoEncontradoException;
import com.middleearth.tienda.exception.ReglaNegocioException;
import com.middleearth.tienda.repository.MovimientoStockRepository;
import com.middleearth.tienda.repository.ProductoRepository;

import lombok.RequiredArgsConstructor;

/* =========================================================
   InventarioService — el almacen
   ---------------------------------------------------------
   Es PKG_INVENTARIO del script de Oracle. Es el UNICO lugar
   del backend que cambia el stock de un producto, y cada vez
   que lo hace deja una fila en MOVIMIENTO_STOCK. Asi no existe
   forma de mover stock sin dejar rastro.

     descontar ... SALIDA  al agregar un producto a una venta
     devolver .... ENTRADA al anular una venta
     reponer ..... ENTRADA de mercaderia nueva (sin venta)
   ========================================================= */
@Service
@RequiredArgsConstructor
public class InventarioService {

    private final ProductoRepository productoRepository;
    private final MovimientoStockRepository movimientoRepository;

    /* DESCONTAR — como PKG_INVENTARIO.DESCONTAR_STOCK
       REGLA 2: un producto INACTIVO no se vende, y tampoco si
       no alcanza el stock. El mensaje dice cuanto queda.
       REGLA 6: baja el stock y queda la SALIDA en el historial.

       shortcut: no bloquea la fila; dos compras en el mismo milisegundo
       podrian pasar las dos. Con trafico real, agregar @Version a Producto. */
    @Transactional
    public void descontar(Producto producto, int cantidad, Venta venta) {
        if (producto.getEstado() != Estado.ACTIVO) {
            throw new ReglaNegocioException("El producto se encuentra inactivo.");
        }
        if (producto.getStock() < cantidad) {
            throw new ReglaNegocioException("Stock insuficiente. Disponible: " + producto.getStock());
        }

        producto.setStock(producto.getStock() - cantidad);
        registrar(producto, TipoMovimiento.SALIDA, cantidad, venta, "Salida por venta");
    }

    /* DEVOLVER — como PKG_INVENTARIO.DEVOLVER_STOCK
       REGLA 7: al anular una venta, el stock vuelve y queda una
       ENTRADA. Aqui no se mira el estado del producto: lo que se
       devuelve entra igual, aunque lo hayan dado de baja. */
    @Transactional
    public void devolver(Producto producto, int cantidad, Venta venta) {
        producto.setStock(producto.getStock() + cantidad);
        registrar(producto, TipoMovimiento.ENTRADA, cantidad, venta, "Devolución por anulación de venta");
    }

    /* REPONER — como PKG_INVENTARIO.REPONER_STOCK
       Mercaderia nueva. Es tambien la forma de darle stock a un
       producto recien creado, que nace en 0 justamente para que
       su primera existencia quede registrada aqui. */
    @Transactional
    public ProductoResponse reponer(Long productoId, int cantidad) {
        Producto producto = productoRepository.findById(productoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Producto inexistente."));

        producto.setStock(producto.getStock() + cantidad);
        registrar(producto, TipoMovimiento.ENTRADA, cantidad, null, "Reposición de stock");

        return ProductoResponse.de(producto);
    }

    @Transactional(readOnly = true)
    public List<MovimientoResponse> listarMovimientos(Long productoId, TipoMovimiento tipo) {
        return movimientoRepository.findAllByOrderByMovimientoIdAsc().stream()
                .filter(m -> productoId == null || m.getProducto().getProductoId().equals(productoId))
                .filter(m -> tipo == null || m.getTipoMovimiento() == tipo)
                .map(MovimientoResponse::de)
                .toList();
    }

    private void registrar(Producto producto, TipoMovimiento tipo, int cantidad, Venta venta, String observacion) {
        MovimientoStock movimiento = new MovimientoStock();
        movimiento.setProducto(producto);
        movimiento.setTipoMovimiento(tipo);
        movimiento.setCantidad(cantidad);
        movimiento.setVenta(venta);
        movimiento.setObservacion(observacion);
        movimientoRepository.save(movimiento);
    }
}
