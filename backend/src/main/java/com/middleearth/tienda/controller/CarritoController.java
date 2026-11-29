package com.middleearth.tienda.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.middleearth.tienda.dto.AgregarProductoRequest;
import com.middleearth.tienda.dto.VentaResponse;
import com.middleearth.tienda.security.UsuarioAutenticado;
import com.middleearth.tienda.service.VentaService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/* El carrito del jugador que tiene la sesion abierta.

   NINGUNA RUTA LLEVA EL ID DEL JUGADOR
   El jugador sale del token (@AuthenticationPrincipal), no de
   la URL ni del cuerpo. Asi nadie puede leer ni tocar el
   carrito de otro cambiando un numero en la peticion. */
@RestController
@RequestMapping("/api/v1/carrito")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CLIENTE')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Carrito", description = "La venta ABIERTA del jugador")
public class CarritoController {

    private final VentaService ventaService;

    @GetMapping
    @Operation(summary = "Devuelve el carrito. 204 si está vacío")
    public ResponseEntity<VentaResponse> ver(@AuthenticationPrincipal UsuarioAutenticado jugador) {
        return ventaService.carritoDe(jugador.id())
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/productos")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Agrega un producto: valida nivel y stock, y descuenta el stock")
    public VentaResponse agregar(@AuthenticationPrincipal UsuarioAutenticado jugador,
                                 @Valid @RequestBody AgregarProductoRequest datos) {
        return ventaService.agregarAlCarrito(jugador.id(), datos.productoId(), datos.cantidad());
    }

    @PostMapping("/confirmar")
    @Operation(summary = "Paga: la venta pasa de ABIERTA a CONFIRMADA")
    public VentaResponse confirmar(@AuthenticationPrincipal UsuarioAutenticado jugador) {
        return ventaService.confirmarCarrito(jugador.id());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Vacía el carrito: anula la venta y devuelve el stock")
    public void vaciar(@AuthenticationPrincipal UsuarioAutenticado jugador) {
        ventaService.vaciarCarrito(jugador.id());
    }
}
