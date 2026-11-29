package com.middleearth.tienda.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.Rol;
import com.middleearth.tienda.entity.Usuario;

/* Spring Data arma la consulta a partir del NOMBRE del metodo:
   findByEmailIgnoreCase -> WHERE LOWER(email) = LOWER(?) */
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    List<Usuario> findByRolInOrderByUsuarioIdAsc(Collection<Rol> roles);

    /* Para elegir al mercader que atiende una venta de la tienda. */
    Optional<Usuario> findFirstByRolAndEstadoOrderByUsuarioIdAsc(Rol rol, Estado estado);

    /* Para no dejar el reino sin administradores activos. */
    long countByRolAndEstadoAndUsuarioIdNot(Rol rol, Estado estado, Long usuarioId);
}
