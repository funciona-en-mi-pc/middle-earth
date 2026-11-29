package com.middleearth.tienda.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.middleearth.tienda.dto.CategoriaResponse;
import com.middleearth.tienda.dto.RazaResponse;
import com.middleearth.tienda.repository.CategoriaRepository;
import com.middleearth.tienda.repository.RazaRepository;

import lombok.RequiredArgsConstructor;

/* Las dos tablas de catalogo, que solo se consultan: RAZA para
   el formulario de registro y CATEGORIA para los filtros.
   Sort.by: sin orden explicito, MySQL las devuelve por el
   indice del nombre (alfabetico) y no por su id. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CatalogoService {

    private final RazaRepository razaRepository;
    private final CategoriaRepository categoriaRepository;

    public List<RazaResponse> listarRazas() {
        return razaRepository.findAll(Sort.by("razaId")).stream().map(RazaResponse::de).toList();
    }

    public List<CategoriaResponse> listarCategorias() {
        return categoriaRepository.findAll(Sort.by("categoriaId")).stream().map(CategoriaResponse::de).toList();
    }
}
