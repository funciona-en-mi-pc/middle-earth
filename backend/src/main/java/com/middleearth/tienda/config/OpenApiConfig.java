package com.middleearth.tienda.config;

import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;

/* =========================================================
   OpenApiConfig — la portada de Swagger
   ---------------------------------------------------------
   Swagger lee los controladores y arma solo la documentacion
   en /swagger-ui.html. Aqui solo se le dice el titulo y como
   se autentica uno.

   @SecurityScheme crea el boton "Authorize": se pega ahi el
   token que devuelve POST /api/v1/auth/login y Swagger lo
   manda en cada peticion, igual que hace el frontend.
   ========================================================= */
@Configuration
@OpenAPIDefinition(info = @Info(
        title = "Middle-earth: The Lost Age — API",
        version = "v1",
        description = "API REST de la tienda de equipamiento de la Tierra Media. "
                + "Para probar los endpoints protegidos: 1) POST /api/v1/auth/login, "
                + "2) copiar el token, 3) boton Authorize."))
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "JWT")
public class OpenApiConfig {
}
