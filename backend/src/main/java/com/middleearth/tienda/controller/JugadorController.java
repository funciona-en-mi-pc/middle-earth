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

import com.middleearth.tienda.dto.JugadorRequest;
import com.middleearth.tienda.dto.JugadorResponse;
import com.middleearth.tienda.dto.JugadorUpdateRequest;
import com.middleearth.tienda.service.JugadorService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/* El CRUD de jugadores. El POST es publico porque ES el
   registro: cualquiera puede crearse una cuenta de jugador.
   Listar, editar y eliminar es cosa del ADMINISTRADOR. */
@RestController
@RequestMapping("/api/v1/jugadores")
@RequiredArgsConstructor
@Tag(name = "Jugadores", description = "Los clientes de la tienda")
public class JugadorController {

    private final JugadorService jugadorService;

    @GetMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Lista los jugadores")
    public List<JugadorResponse> listar() {
        return jugadorService.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra un jugador nuevo (nivel 1, ACTIVO)")
    public JugadorResponse crear(@Valid @RequestBody JugadorRequest datos) {
        return jugadorService.crear(datos);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Edita un jugador")
    public JugadorResponse actualizar(@PathVariable Long id, @Valid @RequestBody JugadorUpdateRequest cambios) {
        return jugadorService.actualizar(id, cambios);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Elimina un jugador que no tenga ventas")
    public void eliminar(@PathVariable Long id) {
        jugadorService.eliminar(id);
    }
}
