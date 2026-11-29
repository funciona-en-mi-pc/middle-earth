package com.middleearth.tienda.security;

import java.io.IOException;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.middleearth.tienda.exception.ErrorResponse;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/* =========================================================
   SecurityConfig — que rutas son publicas y cuales no
   ---------------------------------------------------------
   DOS NIVELES DE PROTECCION

   1. AQUI: publico o con sesion.
      Lo que cualquiera puede ver sin entrar (el catalogo, el
      login, el registro, Swagger) esta en la lista de abajo.
      TODO lo demas exige un token valido.

   2. EN CADA CONTROLADOR: que rol hace falta.
      Con @PreAuthorize("hasRole('ADMINISTRADOR')") encima del
      metodo. Asi el permiso se lee junto al endpoint.

   LOS TRES ROLES (Anexo 1)
     ADMINISTRADOR ... todo
     VENDEDOR ........ solo ver productos y pedidos
     CLIENTE ......... la tienda: su carrito y sus pedidos

   LO QUE SE APAGA, Y POR QUE
     csrf ...... protege formularios con cookies de sesion.
                 Aqui no hay cookies: el token viaja en una
                 cabecera que el navegador no manda solo.
     sesiones .. STATELESS: el servidor no guarda quien entro.
   ========================================================= */
@Configuration
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;
    private final ObjectMapper json;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sesion -> sesion.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(rutas -> rutas
                // Entrar y registrarse
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/login").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/jugadores").permitAll()
                // La vitrina: cualquiera puede mirar
                .requestMatchers(HttpMethod.GET, "/api/v1/productos", "/api/v1/productos/*").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/categorias", "/api/v1/razas").permitAll()
                // Swagger
                .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                // Todo lo demas, con sesion
                .anyRequest().authenticated())
            .exceptionHandling(errores -> errores
                // Sin token (o vencido) en una ruta protegida: 401
                .authenticationEntryPoint((peticion, respuesta, e) ->
                        escribirError(peticion, respuesta, HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar."))
                // Con token, pero sin el rol necesario: 403
                .accessDeniedHandler((peticion, respuesta, e) ->
                        escribirError(peticion, respuesta, HttpStatus.FORBIDDEN, "No tienes permiso para hacer esto.")))
            // Nuestro filtro va ANTES del de usuario y clave de Spring
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /* BCrypt: las claves se guardan como hash con sal. No se
       pueden "descifrar": para revisar un login se vuelve a
       calcular el hash y se comparan. */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /* Los errores de seguridad ocurren ANTES de llegar a los
       controladores, asi que GlobalExceptionHandler no los ve.
       Se escriben aqui con la misma forma (ErrorResponse). */
    private void escribirError(HttpServletRequest peticion, HttpServletResponse respuesta,
                               HttpStatus estado, String mensaje) throws IOException {
        respuesta.setStatus(estado.value());
        respuesta.setContentType(MediaType.APPLICATION_JSON_VALUE);
        respuesta.setCharacterEncoding("UTF-8");
        json.writeValue(respuesta.getWriter(),
                new ErrorResponse(estado.value(), mensaje, peticion.getRequestURI()));
    }
}
