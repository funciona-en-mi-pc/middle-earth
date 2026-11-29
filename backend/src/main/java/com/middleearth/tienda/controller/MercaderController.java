package com.middleearth.tienda.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.middleearth.tienda.dto.MercaderRequest;
import com.middleearth.tienda.dto.MercaderResponse;
import com.middleearth.tienda.dto.MercaderUpdateRequest;
import com.middleearth.tienda.service.MercaderService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/* @PreAuthorize arriba de la clase: vale para TODOS los metodos.
   El personal lo maneja solo el ADMINISTRADOR. */
@RestController
@RequestMapping("/api/v1/mercaderes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMINISTRADOR')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Mercaderes", description = "El personal: administradores y vendedores")
public class MercaderController {

    private final MercaderService mercaderService;

    @GetMapping
    @Operation(summary = "Lista los mercaderes")
    public List<MercaderResponse> listar() {
        return mercaderService.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crea un mercader")
    public MercaderResponse crear(@Valid @RequestBody MercaderRequest datos) {
        return mercaderService.crear(datos);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita un mercader")
    public MercaderResponse actualizar(@PathVariable Long id, @Valid @RequestBody MercaderUpdateRequest cambios) {
        return mercaderService.actualizar(id, cambios);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Elimina un mercader que no haya atendido ventas")
    public void eliminar(@PathVariable Long id) {
        mercaderService.eliminar(id);
    }
}
