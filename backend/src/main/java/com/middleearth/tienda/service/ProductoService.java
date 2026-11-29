package com.middleearth.tienda.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.middleearth.tienda.dto.ProductoRequest;
import com.middleearth.tienda.dto.ProductoResponse;
import com.middleearth.tienda.dto.ProductoUpdateRequest;
import com.middleearth.tienda.entity.Categoria;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.Producto;
import com.middleearth.tienda.exception.RecursoNoEncontradoException;
import com.middleearth.tienda.exception.ReglaNegocioException;
import com.middleearth.tienda.repository.CategoriaRepository;
import com.middleearth.tienda.repository.DetalleVentaRepository;
import com.middleearth.tienda.repository.MovimientoStockRepository;
import com.middleearth.tienda.repository.ProductoRepository;

import lombok.RequiredArgsConstructor;

/* =========================================================
   ProductoService — el catalogo
   ---------------------------------------------------------
   El CRUD de PRODUCTO, como SP_INSERTAR_PRODUCTO,
   SP_ACTUALIZAR_PRODUCTO y SP_ELIMINAR_PRODUCTO del SQL.

   LO QUE ESTE SERVICIO NUNCA HACE: cambiar el stock. Eso es
   trabajo de InventarioService, que deja registro de cada
   movimiento.
   ========================================================= */
@Service
@RequiredArgsConstructor
public class ProductoService {

    private final ProductoRepository productoRepository;
    private final CategoriaRepository categoriaRepository;
    private final DetalleVentaRepository detalleRepository;
    private final MovimientoStockRepository movimientoRepository;
    private final AuditoriaService auditoriaService;

    /* El catalogo, con filtros opcionales (null = sin filtro):
         categoriaId ... solo esa categoria
         soloActivos ... regla 2: lo INACTIVO no se muestra en la tienda
         nivelMaximo ... regla 3: lo que puede usar un jugador de ese nivel */
    @Transactional(readOnly = true)
    public List<ProductoResponse> listar(Long categoriaId, boolean soloActivos, Integer nivelMaximo) {
        // shortcut: filtra en memoria porque el catalogo es chico; con miles de productos, pasar a una consulta.
        return productoRepository.findAll(Sort.by("productoId")).stream()
                .filter(p -> categoriaId == null || p.getCategoria().getCategoriaId().equals(categoriaId))
                .filter(p -> !soloActivos || p.getEstado() == Estado.ACTIVO)
                .filter(p -> nivelMaximo == null || p.getNivelRequerido() <= nivelMaximo)
                .map(ProductoResponse::de)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductoResponse obtener(Long id) {
        return ProductoResponse.de(buscar(id));
    }

    /* ALTA — nace con stock 0 y ACTIVO. La imagen se llama como
       su id: 9.jpg, en frontend/public/img/productos/. */
    @Transactional
    public ProductoResponse crear(ProductoRequest datos) {
        Producto producto = new Producto();
        producto.setCategoria(buscarCategoria(datos.categoriaId()));
        producto.setNombre(datos.nombre().trim());
        producto.setPrecio(datos.precio());
        producto.setNivelRequerido(datos.nivelRequerido());
        producto.setStock(0);
        producto.setEstado(Estado.ACTIVO);

        productoRepository.save(producto);
        producto.setImagen(producto.getProductoId() + ".jpg");

        return ProductoResponse.de(producto);
    }

    /* EDICION — cambia nombre, categoria, precio, nivel y estado.
       REGLA 10: el cambio de precio o de estado queda auditado.
       `quien` es el correo del administrador que hizo el cambio. */
    @Transactional
    public ProductoResponse actualizar(Long id, ProductoUpdateRequest cambios, String quien) {
        Producto producto = buscar(id);
        Integer precioAntes = producto.getPrecio();
        Estado estadoAntes = producto.getEstado();

        if (cambios.nombre() != null) producto.setNombre(cambios.nombre().trim());
        if (cambios.categoriaId() != null) producto.setCategoria(buscarCategoria(cambios.categoriaId()));
        if (cambios.precio() != null) producto.setPrecio(cambios.precio());
        if (cambios.nivelRequerido() != null) producto.setNivelRequerido(cambios.nivelRequerido());
        if (cambios.estado() != null) producto.setEstado(Estado.valueOf(cambios.estado()));

        auditoriaService.registrarCambio(producto, "PRECIO", precioAntes, producto.getPrecio(), quien);
        auditoriaService.registrarCambio(producto, "ESTADO", estadoAntes, producto.getEstado(), quien);

        return ProductoResponse.de(producto);
    }

    /* BAJA — REGLA 9: un producto con ventas o con movimientos
       de stock NO se borra, porque se perderia el historial. Se
       deja INACTIVO, que lo saca de la tienda sin borrar su pasado. */
    @Transactional
    public void eliminar(Long id) {
        Producto producto = buscar(id);

        if (detalleRepository.existsByProductoProductoId(id)
                || movimientoRepository.existsByProductoProductoId(id)) {
            throw new ReglaNegocioException(
                    "No se puede eliminar: el producto tiene ventas o movimientos de stock. Déjalo INACTIVO.");
        }

        productoRepository.delete(producto);
    }

    private Producto buscar(Long id) {
        return productoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Producto inexistente."));
    }

    private Categoria buscarCategoria(Long id) {
        return categoriaRepository.findById(id)
                .orElseThrow(() -> new ReglaNegocioException("Categoría inexistente."));
    }
}
