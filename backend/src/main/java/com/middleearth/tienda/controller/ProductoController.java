package com.middleearth.tienda.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.middleearth.tienda.dto.ProductoRequest;
import com.middleearth.tienda.dto.ProductoResponse;
import com.middleearth.tienda.dto.ProductoUpdateRequest;
import com.middleearth.tienda.dto.ReposicionRequest;
import com.middleearth.tienda.security.UsuarioAutenticado;
import com.middleearth.tienda.service.InventarioService;
import com.middleearth.tienda.service.ProductoService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/* El CRUD de productos.
     GET ................ publico (es la vitrina de la tienda)
     POST, PUT, DELETE .. solo ADMINISTRADOR
   El VENDEDOR puede mirar, pero no cambiar nada (Anexo 1). */
@RestController
@RequestMapping("/api/v1/productos")
@RequiredArgsConstructor
@Tag(name = "Productos", description = "El catálogo de la tienda")
public class ProductoController {

    private final ProductoService productoService;
    private final InventarioService inventarioService;

    /* Quien no es mercader ve SIEMPRE solo los activos, aunque
       pida otra cosa: un producto dado de baja no se muestra en
       la tienda (regla 2). En el panel si, para poder reactivarlo. */
    @GetMapping
    @Operation(summary = "Lista los productos, con filtros opcionales")
    public List<ProductoResponse> listar(
            @RequestParam(required = false) Long categoriaId,
            @RequestParam(defaultValue = "false") boolean soloActivos,
            @RequestParam(required = false) Integer nivelMaximo,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {

        boolean esMercader = usuario != null && !usuario.esCliente();
        return productoService.listar(categoriaId, soloActivos || !esMercader, nivelMaximo);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Devuelve un producto")
    public ProductoResponse obtener(@PathVariable Long id) {
        return productoService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Crea un producto (nace con stock 0)")
    public ProductoResponse crear(@Valid @RequestBody ProductoRequest datos) {
        return productoService.crear(datos);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Edita un producto. El cambio de precio o estado queda auditado")
    public ProductoResponse actualizar(@PathVariable Long id,
                                       @Valid @RequestBody ProductoUpdateRequest cambios,
                                       @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return productoService.actualizar(id, cambios, usuario.email());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Elimina un producto que no tenga ventas ni movimientos")
    public void eliminar(@PathVariable Long id) {
        productoService.eliminar(id);
    }

    @PostMapping("/{id}/reposicion")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Repone stock y registra la ENTRADA")
    public ProductoResponse reponer(@PathVariable Long id, @Valid @RequestBody ReposicionRequest datos) {
        return inventarioService.reponer(id, datos.cantidad());
    }
}
