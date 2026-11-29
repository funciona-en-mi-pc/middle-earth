package com.middleearth.tienda.security;

import java.io.IOException;
import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.repository.UsuarioRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/* =========================================================
   JwtAuthenticationFilter — el portero de cada peticion
   ---------------------------------------------------------
   Se ejecuta UNA vez por peticion, antes del controlador:

     1. Lee la cabecera  Authorization: Bearer <token>
     2. Le pide a JwtService que revise la firma y la fecha
     3. Busca al usuario en la base de datos
     4. Si existe y esta ACTIVO, lo deja anotado en el
        SecurityContext con su rol

   Si no hay token o no sirve, NO corta la peticion: la deja
   seguir como anonima. Quien decide si eso alcanza es
   SecurityConfig (rutas publicas) y @PreAuthorize (roles).

   POR QUE SE VUELVE A LEER EL USUARIO DE LA BASE
   El token dura dos horas. Si en ese rato el administrador
   inactiva la cuenta o le cambia el rol, el cambio se nota en
   la siguiente peticion y no cuando venza el token (regla 1:
   solo participan los ACTIVOS).
   ========================================================= */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String PREFIJO = "Bearer ";

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta,
                                    FilterChain cadena) throws ServletException, IOException {

        String cabecera = peticion.getHeader(HttpHeaders.AUTHORIZATION);

        if (cabecera != null && cabecera.startsWith(PREFIJO)) {
            Long usuarioId = jwtService.leerUsuarioId(cabecera.substring(PREFIJO.length()));

            if (usuarioId != null) {
                usuarioRepository.findById(usuarioId)
                        .filter(Usuario::estaActivo)
                        .ifPresent(this::autenticar);
            }
        }

        cadena.doFilter(peticion, respuesta);
    }

    /* Spring Security espera los roles con el prefijo ROLE_:
       asi funciona hasRole('ADMINISTRADOR') en @PreAuthorize. */
    private void autenticar(Usuario usuario) {
        var principal = new UsuarioAutenticado(usuario.getUsuarioId(), usuario.getEmail(), usuario.getRol());
        var permisos = List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getRol().name()));

        SecurityContextHolder.getContext()
                .setAuthentication(new UsernamePasswordAuthenticationToken(principal, null, permisos));
    }
}
