package com.middleearth.tienda.dto;

import com.middleearth.tienda.entity.Producto;

/* Un producto, con los mismos nombres que usaba el frontend en
   la etapa 2 (camelCase). categoriaNombre viene incluido para
   que la ficha no tenga que pedir las categorias aparte. */
public record ProductoResponse(
        Long productoId,
        Long categoriaId,
        String categoriaNombre,
        String nombre,
        Integer precio,
        Integer stock,
        Integer nivelRequerido,
        String estado,
        String imagen) {

    public static ProductoResponse de(Producto p) {
        return new ProductoResponse(
                p.getProductoId(),
                p.getCategoria().getCategoriaId(),
                p.getCategoria().getNombre(),
                p.getNombre(),
                p.getPrecio(),
                p.getStock(),
                p.getNivelRequerido(),
                p.getEstado().name(),
                p.getImagen());
    }
}
