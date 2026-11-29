package com.middleearth.tienda.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.middleearth.tienda.dto.AuditoriaResponse;
import com.middleearth.tienda.dto.MovimientoResponse;
import com.middleearth.tienda.entity.TipoMovimiento;
import com.middleearth.tienda.service.AuditoriaService;
import com.middleearth.tienda.service.InventarioService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/* Los dos historiales del panel. Son de solo lectura: nadie
   escribe aqui directamente. Las filas las crean los servicios
   cuando se mueve stock o cambia un producto. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMINISTRADOR')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Historiales", description = "Movimientos de stock y auditoría de productos")
public class InventarioController {

    private final InventarioService inventarioService;
    private final AuditoriaService auditoriaService;

    @GetMapping("/movimientos")
    @Operation(summary = "Entradas y salidas de stock")
    public List<MovimientoResponse> movimientos(@RequestParam(required = false) Long productoId,
                                                @RequestParam(required = false) TipoMovimiento tipo) {
        return inventarioService.listarMovimientos(productoId, tipo);
    }

    @GetMapping("/auditoria")
    @Operation(summary = "Cambios de precio y de estado de los productos")
    public List<AuditoriaResponse> auditoria(@RequestParam(required = false) Long productoId,
                                             @RequestParam(required = false) String campo) {
        return auditoriaService.listar(productoId, campo);
    }
}
