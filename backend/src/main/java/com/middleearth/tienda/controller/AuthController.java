package com.middleearth.tienda.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.middleearth.tienda.dto.AuthResponse;
import com.middleearth.tienda.dto.LoginRequest;
import com.middleearth.tienda.security.UsuarioAutenticado;
import com.middleearth.tienda.service.AuthService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/* Los controladores son delgados a proposito: reciben la
   peticion, llaman al servicio y devuelven lo que el servicio
   responde. Las reglas viven en los servicios.

   /api/v1: la version va en la ruta. Si manana cambia la forma
   de una respuesta, se publica /api/v2 y lo viejo sigue andando. */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Autenticación", description = "Entrar al reino y renovar la sesión")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    @Operation(summary = "Inicia sesión y devuelve el token JWT")
    public AuthResponse login(@Valid @RequestBody LoginRequest datos) {
        return authService.login(datos);
    }

    @PostMapping("/renovar")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Cambia un token vigente por uno nuevo")
    public AuthResponse renovar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return authService.renovar(usuario.id());
    }
}
