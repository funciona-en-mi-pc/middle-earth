package com.middleearth.tienda.dto;

import com.middleearth.tienda.entity.Categoria;

public record CategoriaResponse(Long categoriaId, String nombre) {

    public static CategoriaResponse de(Categoria c) {
        return new CategoriaResponse(c.getCategoriaId(), c.getNombre());
    }
}
