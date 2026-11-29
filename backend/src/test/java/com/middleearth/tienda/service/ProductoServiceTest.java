package com.middleearth.tienda.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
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
import org.springframework.data.domain.Sort;

import com.middleearth.tienda.Datos;
import com.middleearth.tienda.dto.ProductoRequest;
import com.middleearth.tienda.dto.ProductoResponse;
import com.middleearth.tienda.dto.ProductoUpdateRequest;
import com.middleearth.tienda.entity.AuditoriaProducto;
import com.middleearth.tienda.entity.Categoria;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.MovimientoStock;
import com.middleearth.tienda.entity.Producto;
import com.middleearth.tienda.entity.TipoMovimiento;
import com.middleearth.tienda.exception.ReglaNegocioException;
import com.middleearth.tienda.repository.AuditoriaProductoRepository;
import com.middleearth.tienda.repository.CategoriaRepository;
import com.middleearth.tienda.repository.DetalleVentaRepository;
import com.middleearth.tienda.repository.MovimientoStockRepository;
import com.middleearth.tienda.repository.ProductoRepository;

/* Pruebas del catalogo, la auditoria (regla 10) y la reposicion
   de stock. AuditoriaService e InventarioService son los de
   verdad; solo los repositorios son de mentira. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ProductoServiceTest {

    @Mock ProductoRepository productoRepository;
    @Mock CategoriaRepository categoriaRepository;
    @Mock DetalleVentaRepository detalleRepository;
    @Mock MovimientoStockRepository movimientoRepository;
    @Mock AuditoriaProductoRepository auditoriaRepository;

    ProductoService productoService;
    InventarioService inventarioService;

    Producto lembas = Datos.lembas();

    @BeforeEach
    void preparar() {
        productoService = new ProductoService(productoRepository, categoriaRepository, detalleRepository,
                movimientoRepository, new AuditoriaService(auditoriaRepository));
        inventarioService = new InventarioService(productoRepository, movimientoRepository);

        when(productoRepository.findById(6L)).thenReturn(Optional.of(lembas));
    }

    @Test
    @DisplayName("Los filtros del catálogo: categoría, solo activos (regla 2) y nivel (regla 3)")
    void filtros() {
        Producto baston = Datos.bastonDeMago();
        Producto retirado = Datos.producto(9, "Espada rota", 10, 1, 1);
        retirado.setEstado(Estado.INACTIVO);
        when(productoRepository.findAll(any(Sort.class))).thenReturn(List.of(lembas, baston, retirado));

        assertThat(productoService.listar(null, false, null)).hasSize(3);
        assertThat(productoService.listar(null, true, null)).hasSize(2);
        /* Lo que puede usar Frodo (nivel 5): el Baston pide 40 */
        assertThat(productoService.listar(null, true, 5))
                .extracting(ProductoResponse::nombre).containsExactly("Lembas");
        assertThat(productoService.listar(99L, false, null)).isEmpty();
    }

    @Test
    @DisplayName("Un producto nuevo nace con stock 0, ACTIVO y con su imagen")
    void crear() {
        Categoria armas = new Categoria();
        armas.setCategoriaId(1L);
        armas.setNombre("Armas");
        when(categoriaRepository.findById(1L)).thenReturn(Optional.of(armas));
        when(productoRepository.save(any(Producto.class))).thenAnswer(llamada -> {
            Producto p = llamada.getArgument(0);
            p.setProductoId(9L);          // el id lo pone la base de datos
            return p;
        });

        ProductoResponse creado = productoService.crear(new ProductoRequest("Anduril", 1L, 9000, 30));

        assertThat(creado.stock()).isZero();
        assertThat(creado.estado()).isEqualTo("ACTIVO");
        assertThat(creado.imagen()).isEqualTo("9.jpg");
    }

    @Test
    @DisplayName("No se crea un producto en una categoría que no existe")
    void categoriaInexistente() {
        when(categoriaRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productoService.crear(new ProductoRequest("Anduril", 99L, 9000, 30)))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("Categoría inexistente.");
    }

    @Test
    @DisplayName("Regla 10: cambiar el precio deja una fila de auditoría con quien lo hizo")
    void cambioDePrecioQuedaAuditado() {
        productoService.actualizar(6L, new ProductoUpdateRequest(null, null, 60, null, null), "elrond@rivendel.me");

        ArgumentCaptor<AuditoriaProducto> fila = ArgumentCaptor.forClass(AuditoriaProducto.class);
        verify(auditoriaRepository).save(fila.capture());
        assertThat(fila.getValue().getCampoModificado()).isEqualTo("PRECIO");
        assertThat(fila.getValue().getValorAnterior()).isEqualTo("50");
        assertThat(fila.getValue().getValorNuevo()).isEqualTo("60");
        assertThat(fila.getValue().getUsuarioBd()).isEqualTo("elrond@rivendel.me");
    }

    @Test
    @DisplayName("Regla 10: cambiar precio y estado a la vez deja dos filas")
    void precioYEstadoDejanDosFilas() {
        productoService.actualizar(6L, new ProductoUpdateRequest(null, null, 60, null, "INACTIVO"), "elrond@rivendel.me");

        verify(auditoriaRepository, times(2)).save(any());
    }

    @Test
    @DisplayName("Regla 10: si el precio queda igual, no se audita nada")
    void sinCambioNoSeAudita() {
        productoService.actualizar(6L, new ProductoUpdateRequest("Lembas élficas", null, 50, 2, "ACTIVO"), "elrond@rivendel.me");

        assertThat(lembas.getNombre()).isEqualTo("Lembas élficas");
        verify(auditoriaRepository, never()).save(any());
    }

    @Test
    @DisplayName("Editar un producto nunca cambia su stock")
    void editarNoTocaElStock() {
        productoService.actualizar(6L, new ProductoUpdateRequest(null, null, 60, null, null), "elrond@rivendel.me");

        assertThat(lembas.getStock()).isEqualTo(40);
    }

    @Test
    @DisplayName("Regla 9: un producto con ventas o movimientos no se borra")
    void productoConHistorialNoSeBorra() {
        when(movimientoRepository.existsByProductoProductoId(6L)).thenReturn(true);

        assertThatThrownBy(() -> productoService.eliminar(6L))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("Déjalo INACTIVO.");

        verify(productoRepository, never()).delete(any());
    }

    @Test
    @DisplayName("Un producto sin historial si se borra")
    void productoSinHistorialSeBorra() {
        productoService.eliminar(6L);

        verify(productoRepository).delete(lembas);
    }

    @Test
    @DisplayName("Reponer sube el stock y deja una ENTRADA sin venta")
    void reponer() {
        ProductoResponse repuesto = inventarioService.reponer(6L, 10);

        assertThat(repuesto.stock()).isEqualTo(50);

        ArgumentCaptor<MovimientoStock> movimiento = ArgumentCaptor.forClass(MovimientoStock.class);
        verify(movimientoRepository).save(movimiento.capture());
        assertThat(movimiento.getValue().getTipoMovimiento()).isEqualTo(TipoMovimiento.ENTRADA);
        assertThat(movimiento.getValue().getVenta()).isNull();
        assertThat(movimiento.getValue().getObservacion()).isEqualTo("Reposición de stock");
    }
}
