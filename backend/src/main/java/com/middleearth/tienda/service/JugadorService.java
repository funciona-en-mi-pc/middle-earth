package com.middleearth.tienda.service;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.middleearth.tienda.dto.JugadorRequest;
import com.middleearth.tienda.dto.JugadorResponse;
import com.middleearth.tienda.dto.JugadorUpdateRequest;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.Raza;
import com.middleearth.tienda.entity.Rol;
import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.exception.RecursoNoEncontradoException;
import com.middleearth.tienda.exception.ReglaNegocioException;
import com.middleearth.tienda.repository.RazaRepository;
import com.middleearth.tienda.repository.UsuarioRepository;
import com.middleearth.tienda.repository.VentaRepository;

import lombok.RequiredArgsConstructor;

/* =========================================================
   JugadorService — los jugadores (usuarios con rol CLIENTE)
   ---------------------------------------------------------
   Hace lo mismo que SP_INSERTAR_JUGADOR, SP_ACTUALIZAR_JUGADOR
   y SP_ELIMINAR_JUGADOR del script de Oracle, con los mismos
   mensajes de error.

   @Transactional: todo lo que hace un metodo se guarda junto
   o no se guarda nada. Es el COMMIT / ROLLBACK del SQL, pero
   lo maneja Spring.
   ========================================================= */
@Service
@RequiredArgsConstructor
public class JugadorService {

    private final UsuarioRepository usuarioRepository;
    private final RazaRepository razaRepository;
    private final VentaRepository ventaRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<JugadorResponse> listar() {
        return usuarioRepository.findByRolInOrderByUsuarioIdAsc(List.of(Rol.CLIENTE)).stream()
                .map(this::aRespuesta)
                .toList();
    }

    /* ALTA — el registro publico. Nace en nivel 1 y ACTIVO: el
       nivel y el estado solo se cambian desde el panel. */
    @Transactional
    public JugadorResponse crear(JugadorRequest datos) {
        Raza raza = razaRepository.findById(datos.razaId())
                .orElseThrow(() -> new ReglaNegocioException("Raza inexistente."));

        String correo = datos.email().trim();
        if (usuarioRepository.findByEmailIgnoreCase(correo).isPresent()) {
            throw new ReglaNegocioException("Ese correo ya tiene una cuenta en el reino.");
        }

        Usuario jugador = new Usuario();
        jugador.setNombre(datos.nombre().trim());
        jugador.setEmail(correo);
        jugador.setPassword(passwordEncoder.encode(datos.password()));
        jugador.setRol(Rol.CLIENTE);
        jugador.setEstado(Estado.ACTIVO);
        jugador.setNivel(1);
        jugador.setRaza(raza);

        return aRespuesta(usuarioRepository.save(jugador));
    }

    /* EDICION — solo cambia lo que llega; lo demas queda igual. */
    @Transactional
    public JugadorResponse actualizar(Long id, JugadorUpdateRequest cambios) {
        Usuario jugador = buscar(id);

        if (cambios.email() != null && !cambios.email().isBlank()) {
            String correo = cambios.email().trim();
            /* Si cambia el correo, no puede chocar con otra cuenta. */
            usuarioRepository.findByEmailIgnoreCase(correo)
                    .filter(otro -> !otro.getUsuarioId().equals(id))
                    .ifPresent(otro -> {
                        throw new ReglaNegocioException("Ese correo ya lo usa otra cuenta.");
                    });
            jugador.setEmail(correo);
        }

        if (cambios.nombre() != null) jugador.setNombre(cambios.nombre().trim());
        if (cambios.nivel() != null) jugador.setNivel(cambios.nivel());
        if (cambios.estado() != null) jugador.setEstado(Estado.valueOf(cambios.estado()));

        if (cambios.razaId() != null) {
            jugador.setRaza(razaRepository.findById(cambios.razaId())
                    .orElseThrow(() -> new ReglaNegocioException("Raza inexistente.")));
        }

        /* Contrasena vacia = se mantiene la que ya tenia. */
        if (cambios.password() != null && !cambios.password().isEmpty()) {
            jugador.setPassword(passwordEncoder.encode(cambios.password()));
        }

        return aRespuesta(jugador);
    }

    /* BAJA — REGLA 9: un jugador con ventas NO se borra, porque
       se perderia el historial. Se deja INACTIVO. La FK tambien lo
       impediria, pero con un error de base de datos poco claro:
       validando antes, el mensaje dice que hacer. */
    @Transactional
    public void eliminar(Long id) {
        Usuario jugador = buscar(id);

        long ventas = ventaRepository.countByJugadorUsuarioId(id);
        if (ventas > 0) {
            throw new ReglaNegocioException(
                    "No se puede eliminar: el jugador tiene " + ventas + " venta(s). Déjalo INACTIVO.");
        }

        usuarioRepository.delete(jugador);
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id)
                .filter(Usuario::esCliente)
                .orElseThrow(() -> new RecursoNoEncontradoException("Jugador inexistente."));
    }

    private JugadorResponse aRespuesta(Usuario jugador) {
        // shortcut: una consulta de conteo por jugador; con cientos de jugadores, pasar a un GROUP BY.
        return JugadorResponse.de(jugador, ventaRepository.countByJugadorUsuarioId(jugador.getUsuarioId()));
    }
}
