package com.middleearth.tienda.service;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.middleearth.tienda.dto.MercaderRequest;
import com.middleearth.tienda.dto.MercaderResponse;
import com.middleearth.tienda.dto.MercaderUpdateRequest;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.Rol;
import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.exception.RecursoNoEncontradoException;
import com.middleearth.tienda.exception.ReglaNegocioException;
import com.middleearth.tienda.repository.UsuarioRepository;
import com.middleearth.tienda.repository.VentaRepository;

import lombok.RequiredArgsConstructor;

/* =========================================================
   MercaderService — el personal de la tienda
   ---------------------------------------------------------
   Los mercaderes son los usuarios con rol ADMINISTRADOR o
   VENDEDOR. Su "cargo" ES su rol en el sistema.

   LA PROTECCION QUE NO ESTA EN EL SQL
   Nunca se puede dejar el reino sin ningun ADMINISTRADOR
   activo: nadie podria volver a administrar nada.
   ========================================================= */
@Service
@RequiredArgsConstructor
public class MercaderService {

    private static final List<Rol> CARGOS = List.of(Rol.ADMINISTRADOR, Rol.VENDEDOR);
    private static final String SIN_ADMINISTRADOR = "No puedes dejar el reino sin ningún ADMINISTRADOR activo.";

    private final UsuarioRepository usuarioRepository;
    private final VentaRepository ventaRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<MercaderResponse> listar() {
        return usuarioRepository.findByRolInOrderByUsuarioIdAsc(CARGOS).stream()
                .map(this::aRespuesta)
                .toList();
    }

    @Transactional
    public MercaderResponse crear(MercaderRequest datos) {
        String correo = datos.email().trim();
        if (usuarioRepository.findByEmailIgnoreCase(correo).isPresent()) {
            throw new ReglaNegocioException("Ese correo ya tiene una cuenta en el reino.");
        }

        Usuario mercader = new Usuario();
        mercader.setNombre(datos.nombre().trim());
        mercader.setEmail(correo);
        mercader.setPassword(passwordEncoder.encode(datos.password()));
        mercader.setRol(Rol.valueOf(datos.cargo()));
        mercader.setEstado(Estado.ACTIVO);

        return aRespuesta(usuarioRepository.save(mercader));
    }

    @Transactional
    public MercaderResponse actualizar(Long id, MercaderUpdateRequest cambios) {
        Usuario mercader = buscar(id);
        boolean mandaba = mercader.getRol() == Rol.ADMINISTRADOR && mercader.estaActivo();

        if (cambios.email() != null && !cambios.email().isBlank()) {
            String correo = cambios.email().trim();
            usuarioRepository.findByEmailIgnoreCase(correo)
                    .filter(otro -> !otro.getUsuarioId().equals(id))
                    .ifPresent(otro -> {
                        throw new ReglaNegocioException("Ese correo ya lo usa otra cuenta.");
                    });
            mercader.setEmail(correo);
        }

        if (cambios.nombre() != null) mercader.setNombre(cambios.nombre().trim());
        if (cambios.cargo() != null) mercader.setRol(Rol.valueOf(cambios.cargo()));
        if (cambios.estado() != null) mercader.setEstado(Estado.valueOf(cambios.estado()));

        if (cambios.password() != null && !cambios.password().isEmpty()) {
            mercader.setPassword(passwordEncoder.encode(cambios.password()));
        }

        /* Si era el ultimo administrador activo y deja de serlo,
           se rechaza. Al lanzar la excepcion, @Transactional
           deshace los cambios de arriba (ROLLBACK). */
        boolean sigueMandando = mercader.getRol() == Rol.ADMINISTRADOR && mercader.estaActivo();
        if (mandaba && !sigueMandando && otrosAdministradoresActivos(id) == 0) {
            throw new ReglaNegocioException(SIN_ADMINISTRADOR);
        }

        return aRespuesta(mercader);
    }

    /* REGLA 9: un mercader que atendio ventas NO se borra. */
    @Transactional
    public void eliminar(Long id) {
        Usuario mercader = buscar(id);

        long ventas = ventaRepository.countByMercaderUsuarioId(id);
        if (ventas > 0) {
            throw new ReglaNegocioException(
                    "No se puede eliminar: el mercader atendió " + ventas + " venta(s). Déjalo INACTIVO.");
        }

        if (mercader.getRol() == Rol.ADMINISTRADOR && mercader.estaActivo()
                && otrosAdministradoresActivos(id) == 0) {
            throw new ReglaNegocioException(SIN_ADMINISTRADOR);
        }

        usuarioRepository.delete(mercader);
    }

    private long otrosAdministradoresActivos(Long exceptoId) {
        return usuarioRepository.countByRolAndEstadoAndUsuarioIdNot(Rol.ADMINISTRADOR, Estado.ACTIVO, exceptoId);
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id)
                .filter(u -> !u.esCliente())
                .orElseThrow(() -> new RecursoNoEncontradoException("Mercader inexistente."));
    }

    private MercaderResponse aRespuesta(Usuario mercader) {
        return MercaderResponse.de(mercader, ventaRepository.countByMercaderUsuarioId(mercader.getUsuarioId()));
    }
}
