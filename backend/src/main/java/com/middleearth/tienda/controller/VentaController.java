package com.middleearth.tienda.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.middleearth.tienda.dto.VentaResponse;
import com.middleearth.tienda.entity.EstadoVenta;
import com.middleearth.tienda.security.UsuarioAutenticado;
import com.middleearth.tienda.service.VentaService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/* Las ventas (los pedidos).
     /mias ......... el CLIENTE ve sus compras
     listar ........ ADMINISTRADOR y VENDEDOR ven todas
     detalle ....... el mercader, cualquiera; el cliente, solo las suyas
     anular ........ solo ADMINISTRADOR */
@RestController
@RequestMapping("/api/v1/ventas")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Ventas", description = "Los pedidos del reino")
public class VentaController {

    private final VentaService ventaService;

    @GetMapping("/mias")
    @PreAuthorize("hasRole('CLIENTE')")
    @Operation(summary = "Los pedidos del jugador con la sesión abierta")
    public List<VentaResponse> mias(@AuthenticationPrincipal UsuarioAutenticado jugador) {
        return ventaService.pedidosDe(jugador.id());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'VENDEDOR')")
    @Operation(summary = "Lista todas las ventas, con filtro opcional por estado")
    public List<VentaResponse> listar(@RequestParam(required = false) EstadoVenta estado) {
        return ventaService.listar(estado);
    }

    @GetMapping("/{id}")
    @Operation(summary = "El detalle de una venta")
    public VentaResponse obtener(@PathVariable Long id, @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ventaService.obtener(id, usuario);
    }

    @PostMapping("/{id}/anular")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(summary = "Anula una venta y devuelve su stock al almacén")
    public VentaResponse anular(@PathVariable Long id) {
        return ventaService.anularVenta(id);
    }
}
