package com.middleearth.tienda.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.middleearth.tienda.dto.VentaResponse;
import com.middleearth.tienda.entity.DetalleVenta;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.EstadoVenta;
import com.middleearth.tienda.entity.Producto;
import com.middleearth.tienda.entity.Rol;
import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.entity.Venta;
import com.middleearth.tienda.exception.RecursoNoEncontradoException;
import com.middleearth.tienda.exception.ReglaNegocioException;
import com.middleearth.tienda.repository.ProductoRepository;
import com.middleearth.tienda.repository.UsuarioRepository;
import com.middleearth.tienda.repository.VentaRepository;
import com.middleearth.tienda.security.UsuarioAutenticado;

import lombok.RequiredArgsConstructor;

/* =========================================================
   VentaService — la venta completa
   ---------------------------------------------------------
   Es PKG_VENTAS del script de Oracle, y como alla, le DELEGA
   el stock a InventarioService. Aqui se decide si la venta
   puede seguir; alla se mueve el stock y se registra.

   EL CICLO DE UNA VENTA (regla 4)
       nace ABIERTA ........ es el carrito del jugador
       agregar producto .... solo si esta ABIERTA
       confirmar ........... pasa a CONFIRMADA
       anular .............. pasa a ANULADA y devuelve el stock

   AHORA SI HAY COMMIT Y ROLLBACK
   En la etapa 2 (localStorage) cada paso se guardaba por
   separado y el orden era lo unico que protegia los datos.
   Con @Transactional, si cualquier paso falla se deshace todo:
   no puede quedar stock descontado sin su linea de venta.
   ========================================================= */
@Service
@RequiredArgsConstructor
public class VentaService {

    private final VentaRepository ventaRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProductoRepository productoRepository;
    private final InventarioService inventarioService;

    /* =====================================================
       EL CARRITO — lo usa el jugador desde la tienda
       ===================================================== */

    @Transactional(readOnly = true)
    public Optional<VentaResponse> carritoDe(Long jugadorId) {
        return ventaRepository.findFirstByJugadorUsuarioIdAndEstado(jugadorId, EstadoVenta.ABIERTA)
                .map(VentaResponse::de);
    }

    /* AGREGAR — como PKG_VENTAS.AGREGAR_PRODUCTO.
       El paso con mas reglas de todo el proyecto:
         el jugador esta ACTIVO ......... regla 1
         la venta esta ABIERTA .......... regla 4 (si no hay, se abre)
         el nivel del jugador alcanza ... regla 3
         estado y stock del producto .... regla 2 (InventarioService)
         queda la SALIDA de stock ....... regla 6
         se copia el precio de hoy ...... regla 8 */
    @Transactional
    public VentaResponse agregarAlCarrito(Long jugadorId, Long productoId, int cantidad) {
        Usuario jugador = usuarioRepository.findById(jugadorId)
                .filter(u -> u.esCliente() && u.estaActivo())
                .orElseThrow(() -> new ReglaNegocioException("Jugador inexistente o inactivo."));

        Producto producto = productoRepository.findById(productoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Producto inexistente."));

        /* REGLA 3: Frodo es nivel 5 y el Baston de Mago pide 40. */
        if (jugador.getNivel() < producto.getNivelRequerido()) {
            throw new ReglaNegocioException("Nivel insuficiente. Nivel del jugador: " + jugador.getNivel()
                    + ", nivel requerido: " + producto.getNivelRequerido());
        }

        Venta venta = ventaRepository.findFirstByJugadorUsuarioIdAndEstado(jugadorId, EstadoVenta.ABIERTA)
                .orElseGet(() -> abrirVenta(jugador));

        /* El stock se descuenta ANTES de anotar la linea: si no
           alcanza, salta la excepcion y no se guarda nada. */
        inventarioService.descontar(producto, cantidad, venta);

        DetalleVenta linea = new DetalleVenta();
        linea.setVenta(venta);
        linea.setProducto(producto);
        linea.setCantidad(cantidad);
        linea.setPrecioUnitario(producto.getPrecio());   // regla 8
        venta.getDetalles().add(linea);

        return VentaResponse.de(ventaRepository.save(venta));
    }

    /* CONFIRMAR — como PKG_VENTAS.CONFIRMAR_VENTA.
       El stock ya se desconto al agregar, asi que aqui solo
       cambia el estado.
       REGLA 5: no se confirma una venta sin productos. */
    @Transactional
    public VentaResponse confirmarCarrito(Long jugadorId) {
        Venta venta = ventaRepository.findFirstByJugadorUsuarioIdAndEstado(jugadorId, EstadoVenta.ABIERTA)
                .orElseThrow(() -> new ReglaNegocioException("La venta no tiene productos."));

        if (venta.getDetalles().isEmpty()) {
            throw new ReglaNegocioException("La venta no tiene productos.");
        }

        venta.setEstado(EstadoVenta.CONFIRMADA);
        return VentaResponse.de(venta);
    }

    /* Vaciar el carrito ES anular la venta abierta: el stock
       vuelve al almacen y queda registrado. */
    @Transactional
    public void vaciarCarrito(Long jugadorId) {
        ventaRepository.findFirstByJugadorUsuarioIdAndEstado(jugadorId, EstadoVenta.ABIERTA)
                .ifPresent(this::anular);
    }

    /* =====================================================
       CONSULTAS
       ===================================================== */

    /* Mis pedidos: las compras del jugador, sin el carrito. */
    @Transactional(readOnly = true)
    public List<VentaResponse> pedidosDe(Long jugadorId) {
        return ventaRepository
                .findByJugadorUsuarioIdAndEstadoNotOrderByVentaIdAsc(jugadorId, EstadoVenta.ABIERTA).stream()
                .map(VentaResponse::de)
                .toList();
    }

    /* Todas las ventas del reino, para el panel. */
    @Transactional(readOnly = true)
    public List<VentaResponse> listar(EstadoVenta estado) {
        List<Venta> ventas = estado == null
                ? ventaRepository.findAllByOrderByVentaIdAsc()
                : ventaRepository.findByEstadoOrderByVentaIdAsc(estado);

        return ventas.stream().map(VentaResponse::de).toList();
    }

    /* El detalle de una venta. Un mercader ve cualquiera; un
       jugador, solo las suyas. Si no es suya se responde lo mismo
       que si no existiera: asi no confirmamos que ese numero existe. */
    @Transactional(readOnly = true)
    public VentaResponse obtener(Long ventaId, UsuarioAutenticado quien) {
        return ventaRepository.findById(ventaId)
                .filter(v -> !quien.esCliente() || v.getJugador().getUsuarioId().equals(quien.id()))
                .map(VentaResponse::de)
                .orElseThrow(() -> new RecursoNoEncontradoException("Venta inexistente."));
    }

    /* =====================================================
       ANULAR — como PKG_VENTAS.ANULAR_VENTA
       REGLA 7: devuelve el stock producto por producto y deja
       una ENTRADA por cada uno. En el SQL se hacia recorriendo
       el cursor c_detalle; aqui, con un for sobre las lineas.
       ===================================================== */
    @Transactional
    public VentaResponse anularVenta(Long ventaId) {
        Venta venta = ventaRepository.findById(ventaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Venta inexistente."));

        anular(venta);
        return VentaResponse.de(venta);
    }

    private void anular(Venta venta) {
        if (venta.getEstado() == EstadoVenta.ANULADA) {
            throw new ReglaNegocioException("La venta ya se encuentra anulada.");
        }

        for (DetalleVenta linea : venta.getDetalles()) {
            inventarioService.devolver(linea.getProducto(), linea.getCantidad(), venta);
        }

        venta.setEstado(EstadoVenta.ANULADA);
    }

    /* Como PKG_VENTAS.REGISTRAR_VENTA. VENTA.mercader_id es NOT
       NULL, asi que toda venta necesita quien la atienda: el
       primer VENDEDOR activo y, si no hay, un ADMINISTRADOR.
       REGLA 1: el mercader tambien tiene que estar ACTIVO. */
    private Venta abrirVenta(Usuario jugador) {
        Usuario mercader = usuarioRepository
                .findFirstByRolAndEstadoOrderByUsuarioIdAsc(Rol.VENDEDOR, Estado.ACTIVO)
                .or(() -> usuarioRepository.findFirstByRolAndEstadoOrderByUsuarioIdAsc(Rol.ADMINISTRADOR, Estado.ACTIVO))
                .orElseThrow(() -> new ReglaNegocioException("Mercader inexistente o inactivo."));

        Venta venta = new Venta();
        venta.setJugador(jugador);
        venta.setMercader(mercader);
        return ventaRepository.save(venta);
    }
}
