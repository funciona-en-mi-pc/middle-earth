package com.middleearth.tienda.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.middleearth.tienda.dto.CategoriaResponse;
import com.middleearth.tienda.dto.RazaResponse;
import com.middleearth.tienda.service.CatalogoService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Catálogos", description = "Razas y categorías (público)")
public class CatalogoController {

    private final CatalogoService catalogoService;

    @GetMapping("/razas")
    @Operation(summary = "Lista las razas")
    public List<RazaResponse> razas() {
        return catalogoService.listarRazas();
    }

    @GetMapping("/categorias")
    @Operation(summary = "Lista las categorías")
    public List<CategoriaResponse> categorias() {
        return catalogoService.listarCategorias();
    }
}
