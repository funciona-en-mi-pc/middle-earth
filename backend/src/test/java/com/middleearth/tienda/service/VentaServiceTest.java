package com.middleearth.tienda.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import com.middleearth.tienda.Datos;
import com.middleearth.tienda.dto.VentaResponse;
import com.middleearth.tienda.entity.DetalleVenta;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.EstadoVenta;
import com.middleearth.tienda.entity.MovimientoStock;
import com.middleearth.tienda.entity.Producto;
import com.middleearth.tienda.entity.Rol;
import com.middleearth.tienda.entity.TipoMovimiento;
import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.entity.Venta;
import com.middleearth.tienda.exception.RecursoNoEncontradoException;
import com.middleearth.tienda.exception.ReglaNegocioException;
import com.middleearth.tienda.repository.MovimientoStockRepository;
import com.middleearth.tienda.repository.ProductoRepository;
import com.middleearth.tienda.repository.UsuarioRepository;
import com.middleearth.tienda.repository.VentaRepository;
import com.middleearth.tienda.security.UsuarioAutenticado;

/* =========================================================
   Pruebas de VentaService — las reglas de la venta
   ---------------------------------------------------------
   Son las mismas pruebas de la seccion 15 del script de Oracle
   y de ventaService.spec.js de la etapa 2, ahora en Java.

   COMO ESTAN HECHAS
   Pruebas UNITARIAS: no hay base de datos ni servidor. Los
   repositorios son de mentira (@Mock de Mockito): se les dice
   que devolver y despues se les pregunta que les pidieron
   guardar. InventarioService SI es el de verdad, porque las
   reglas de stock son parte de lo que se quiere probar.
   ========================================================= */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class VentaServiceTest {

    @Mock VentaRepository ventaRepository;
    @Mock UsuarioRepository usuarioRepository;
    @Mock ProductoRepository productoRepository;
    @Mock MovimientoStockRepository movimientoRepository;

    VentaService ventaService;

    Usuario frodo = Datos.frodo();
    Usuario gandalf = Datos.gandalf();

    @BeforeEach
    void preparar() {
        var inventario = new InventarioService(productoRepository, movimientoRepository);
        ventaService = new VentaService(ventaRepository, usuarioRepository, productoRepository, inventario);

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(frodo));
        when(usuarioRepository.findById(5L)).thenReturn(Optional.of(gandalf));
        when(usuarioRepository.findFirstByRolAndEstadoOrderByUsuarioIdAsc(Rol.VENDEDOR, Estado.ACTIVO))
                .thenReturn(Optional.of(Datos.cebadilla()));
        /* save devuelve lo mismo que recibe, como el repositorio real */
        when(ventaRepository.save(any(Venta.class))).thenAnswer(llamada -> llamada.getArgument(0));
    }

    private Producto enCatalogo(Producto producto) {
        when(productoRepository.findById(producto.getProductoId())).thenReturn(Optional.of(producto));
        return producto;
    }

    private Venta ventaDe(Usuario jugador, EstadoVenta estado, Producto producto, int cantidad) {
        Venta venta = new Venta();
        venta.setVentaId(1001L);
        venta.setJugador(jugador);
        venta.setMercader(Datos.cebadilla());
        venta.setEstado(estado);

        if (producto != null) {
            DetalleVenta linea = new DetalleVenta();
            linea.setVenta(venta);
            linea.setProducto(producto);
            linea.setCantidad(cantidad);
            linea.setPrecioUnitario(producto.getPrecio());
            venta.getDetalles().add(linea);
        }
        return venta;
    }

    private void carritoDe(Usuario jugador, Venta venta) {
        when(ventaRepository.findFirstByJugadorUsuarioIdAndEstado(jugador.getUsuarioId(), EstadoVenta.ABIERTA))
                .thenReturn(Optional.ofNullable(venta));
    }

    // ---------- AGREGAR AL CARRITO ----------

    @Test
    @DisplayName("Regla 3: Frodo (nivel 5) no puede comprar el Bastón de Mago (nivel 40)")
    void nivelInsuficiente() {
        Producto baston = enCatalogo(Datos.bastonDeMago());

        assertThatThrownBy(() -> ventaService.agregarAlCarrito(1L, 8L, 1))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("Nivel insuficiente. Nivel del jugador: 5, nivel requerido: 40");

        assertThat(baston.getStock()).isEqualTo(4);          // el stock no se toco
        verify(ventaRepository, never()).save(any());        // ni se abrio una venta
    }

    @Test
    @DisplayName("Regla 3: Gandalf (nivel 50) sí puede comprar el Bastón de Mago")
    void nivelSuficiente() {
        enCatalogo(Datos.bastonDeMago());

        VentaResponse venta = ventaService.agregarAlCarrito(5L, 8L, 1);

        assertThat(venta.estado()).isEqualTo("ABIERTA");
        assertThat(venta.cantidadProductos()).isEqualTo(1);
    }

    @Test
    @DisplayName("Regla 2: no se venden 999 Cotas de Mithril si solo quedan 3")
    void stockInsuficiente() {
        Producto cota = enCatalogo(Datos.cotaDeMithril());

        assertThatThrownBy(() -> ventaService.agregarAlCarrito(5L, 4L, 999))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("Stock insuficiente. Disponible: 3");

        assertThat(cota.getStock()).isEqualTo(3);
    }

    @Test
    @DisplayName("Regla 2: un producto INACTIVO no se vende")
    void productoInactivo() {
        Producto lembas = enCatalogo(Datos.lembas());
        lembas.setEstado(Estado.INACTIVO);

        assertThatThrownBy(() -> ventaService.agregarAlCarrito(1L, 6L, 1))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("El producto se encuentra inactivo.");
    }

    @Test
    @DisplayName("Regla 1: un jugador INACTIVO no compra")
    void jugadorInactivo() {
        frodo.setEstado(Estado.INACTIVO);
        enCatalogo(Datos.lembas());

        assertThatThrownBy(() -> ventaService.agregarAlCarrito(1L, 6L, 1))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("Jugador inexistente o inactivo.");
    }

    @Test
    @DisplayName("Regla 1: sin ningún mercader activo no se puede abrir una venta")
    void sinMercaderActivo() {
        when(usuarioRepository.findFirstByRolAndEstadoOrderByUsuarioIdAsc(any(), any()))
                .thenReturn(Optional.empty());
        enCatalogo(Datos.lembas());

        assertThatThrownBy(() -> ventaService.agregarAlCarrito(1L, 6L, 1))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("Mercader inexistente o inactivo.");
    }

    @Test
    @DisplayName("Reglas 6 y 8: al agregar baja el stock, queda una SALIDA y se copia el precio de hoy")
    void agregarDescuentaStockYCopiaElPrecio() {
        Producto lembas = enCatalogo(Datos.lembas());

        VentaResponse venta = ventaService.agregarAlCarrito(1L, 6L, 2);

        assertThat(lembas.getStock()).isEqualTo(38);                         // 40 - 2
        assertThat(venta.total()).isEqualTo(100);                            // 2 x 50
        assertThat(venta.detalles().get(0).precioUnitario()).isEqualTo(50);  // regla 8
        assertThat(venta.mercaderNombre()).isEqualTo("Cebadilla");

        ArgumentCaptor<MovimientoStock> movimiento = ArgumentCaptor.forClass(MovimientoStock.class);
        verify(movimientoRepository).save(movimiento.capture());
        assertThat(movimiento.getValue().getTipoMovimiento()).isEqualTo(TipoMovimiento.SALIDA);
        assertThat(movimiento.getValue().getCantidad()).isEqualTo(2);
    }

    @Test
    @DisplayName("Regla 8: si el precio sube después, la línea ya vendida no cambia")
    void elPrecioDeLaLineaNoCambia() {
        Producto lembas = enCatalogo(Datos.lembas());

        VentaResponse venta = ventaService.agregarAlCarrito(1L, 6L, 1);
        lembas.setPrecio(999);

        assertThat(venta.detalles().get(0).precioUnitario()).isEqualTo(50);
    }

    @Test
    @DisplayName("El carrito se reutiliza: el segundo producto va a la misma venta ABIERTA")
    void reutilizaLaVentaAbierta() {
        Venta abierta = ventaDe(frodo, EstadoVenta.ABIERTA, Datos.lembas(), 1);
        carritoDe(frodo, abierta);
        enCatalogo(Datos.producto(7, "Miruvor", 120, 25, 1));

        VentaResponse venta = ventaService.agregarAlCarrito(1L, 7L, 1);

        assertThat(venta.ventaId()).isEqualTo(1001L);
        assertThat(venta.detalles()).hasSize(2);
        assertThat(venta.total()).isEqualTo(170);
    }

    @Test
    @DisplayName("Un producto que no existe responde 404")
    void productoInexistente() {
        when(productoRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> ventaService.agregarAlCarrito(1L, 99L, 1))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessage("Producto inexistente.");
    }

    // ---------- CONFIRMAR ----------

    @Test
    @DisplayName("Regla 4: confirmar pasa la venta de ABIERTA a CONFIRMADA")
    void confirmar() {
        carritoDe(frodo, ventaDe(frodo, EstadoVenta.ABIERTA, Datos.lembas(), 2));

        assertThat(ventaService.confirmarCarrito(1L).estado()).isEqualTo("CONFIRMADA");
    }

    @Test
    @DisplayName("Regla 5: no se confirma una venta sin productos")
    void confirmarSinProductos() {
        carritoDe(frodo, ventaDe(frodo, EstadoVenta.ABIERTA, null, 0));

        assertThatThrownBy(() -> ventaService.confirmarCarrito(1L))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("La venta no tiene productos.");
    }

    // ---------- ANULAR ----------

    @Test
    @DisplayName("Regla 7: anular devuelve el stock y deja una ENTRADA")
    void anularDevuelveElStock() {
        Producto lembas = Datos.lembas();
        lembas.setStock(38);                                   // ya se vendieron 2
        Venta venta = ventaDe(frodo, EstadoVenta.CONFIRMADA, lembas, 2);
        when(ventaRepository.findById(1001L)).thenReturn(Optional.of(venta));

        VentaResponse anulada = ventaService.anularVenta(1001L);

        assertThat(anulada.estado()).isEqualTo("ANULADA");
        assertThat(lembas.getStock()).isEqualTo(40);

        ArgumentCaptor<MovimientoStock> movimiento = ArgumentCaptor.forClass(MovimientoStock.class);
        verify(movimientoRepository).save(movimiento.capture());
        assertThat(movimiento.getValue().getTipoMovimiento()).isEqualTo(TipoMovimiento.ENTRADA);
    }

    @Test
    @DisplayName("Regla 7: una venta no se anula dos veces")
    void noSeAnulaDosVeces() {
        Venta venta = ventaDe(frodo, EstadoVenta.ANULADA, Datos.lembas(), 2);
        when(ventaRepository.findById(1001L)).thenReturn(Optional.of(venta));

        assertThatThrownBy(() -> ventaService.anularVenta(1001L))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("La venta ya se encuentra anulada.");
    }

    @Test
    @DisplayName("Vaciar el carrito anula la venta abierta y devuelve el stock")
    void vaciarCarrito() {
        Producto lembas = Datos.lembas();
        lembas.setStock(38);
        Venta abierta = ventaDe(frodo, EstadoVenta.ABIERTA, lembas, 2);
        carritoDe(frodo, abierta);

        ventaService.vaciarCarrito(1L);

        assertThat(abierta.getEstado()).isEqualTo(EstadoVenta.ANULADA);
        assertThat(lembas.getStock()).isEqualTo(40);
    }

    // ---------- VER UNA VENTA ----------

    @Test
    @DisplayName("Un jugador no puede ver la boleta de otro: responde como si no existiera")
    void laBoletaEsDeQuienLaCompro() {
        Venta deFrodo = ventaDe(frodo, EstadoVenta.CONFIRMADA, Datos.lembas(), 1);
        when(ventaRepository.findById(1001L)).thenReturn(Optional.of(deFrodo));

        var gandalfConSesion = new UsuarioAutenticado(5L, "gandalf@reino.me", Rol.CLIENTE);
        var frodoConSesion = new UsuarioAutenticado(1L, "frodo@reino.me", Rol.CLIENTE);
        var vendedor = new UsuarioAutenticado(7L, "cebadilla@reino.me", Rol.VENDEDOR);

        assertThatThrownBy(() -> ventaService.obtener(1001L, gandalfConSesion))
                .isInstanceOf(RecursoNoEncontradoException.class);
        assertThat(ventaService.obtener(1001L, frodoConSesion).ventaId()).isEqualTo(1001L);
        assertThat(ventaService.obtener(1001L, vendedor).ventaId()).isEqualTo(1001L);
    }
}
