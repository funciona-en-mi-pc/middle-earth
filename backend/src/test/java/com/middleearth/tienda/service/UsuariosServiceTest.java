package com.middleearth.tienda.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.middleearth.tienda.Datos;
import com.middleearth.tienda.dto.JugadorRequest;
import com.middleearth.tienda.dto.JugadorResponse;
import com.middleearth.tienda.dto.JugadorUpdateRequest;
import com.middleearth.tienda.dto.MercaderUpdateRequest;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.Raza;
import com.middleearth.tienda.entity.Rol;
import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.exception.RecursoNoEncontradoException;
import com.middleearth.tienda.exception.ReglaNegocioException;
import com.middleearth.tienda.repository.RazaRepository;
import com.middleearth.tienda.repository.UsuarioRepository;
import com.middleearth.tienda.repository.VentaRepository;

/* Pruebas de JugadorService y MercaderService: el registro, la
   regla 9 (con ventas no se borra) y la proteccion del ultimo
   administrador. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class UsuariosServiceTest {

    @Mock UsuarioRepository usuarioRepository;
    @Mock RazaRepository razaRepository;
    @Mock VentaRepository ventaRepository;

    PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);   // costo bajo: pruebas rapidas
    JugadorService jugadorService;
    MercaderService mercaderService;

    @BeforeEach
    void preparar() {
        jugadorService = new JugadorService(usuarioRepository, razaRepository, ventaRepository, passwordEncoder);
        mercaderService = new MercaderService(usuarioRepository, ventaRepository, passwordEncoder);

        Raza hobbit = new Raza();
        hobbit.setRazaId(1L);
        hobbit.setNombre("Hobbit");
        when(razaRepository.findById(1L)).thenReturn(Optional.of(hobbit));
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(llamada -> llamada.getArgument(0));
    }

    // ---------- JUGADORES ----------

    @Test
    @DisplayName("El registro crea un jugador de nivel 1, ACTIVO y con la clave cifrada")
    void registro() {
        JugadorResponse creado = jugadorService.crear(
                new JugadorRequest(" Samsagaz ", "sam@comarca.me", 1L, "papas123"));

        assertThat(creado.nombre()).isEqualTo("Samsagaz");
        assertThat(creado.nivel()).isEqualTo(1);
        assertThat(creado.estado()).isEqualTo("ACTIVO");

        ArgumentCaptor<Usuario> guardado = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioRepository).save(guardado.capture());
        assertThat(guardado.getValue().getRol()).isEqualTo(Rol.CLIENTE);
        /* En la base queda el hash BCrypt, nunca la clave */
        assertThat(guardado.getValue().getPassword()).isNotEqualTo("papas123").startsWith("$2a$");
        assertThat(passwordEncoder.matches("papas123", guardado.getValue().getPassword())).isTrue();
    }

    @Test
    @DisplayName("No se registran dos cuentas con el mismo correo")
    void correoRepetido() {
        when(usuarioRepository.findByEmailIgnoreCase("frodo@comarca.me")).thenReturn(Optional.of(Datos.frodo()));

        assertThatThrownBy(() -> jugadorService.crear(new JugadorRequest("Otro", "frodo@comarca.me", 1L, "clave1")))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("Ese correo ya tiene una cuenta en el reino.");
    }

    @Test
    @DisplayName("No se registra un jugador con una raza que no existe")
    void razaInexistente() {
        when(razaRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> jugadorService.crear(new JugadorRequest("Otro", "otro@reino.me", 99L, "clave1")))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("Raza inexistente.");
    }

    @Test
    @DisplayName("Editar con la contraseña vacía mantiene la que ya tenía")
    void contrasenaVaciaNoCambia() {
        Usuario frodo = Datos.frodo();
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(frodo));

        jugadorService.actualizar(1L, new JugadorUpdateRequest(null, null, null, 6, null, ""));

        assertThat(frodo.getNivel()).isEqualTo(6);
        assertThat(frodo.getPassword()).isEqualTo("hash");
    }

    @Test
    @DisplayName("Regla 9: un jugador con ventas no se borra")
    void jugadorConVentasNoSeBorra() {
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(Datos.frodo()));
        when(ventaRepository.countByJugadorUsuarioId(1L)).thenReturn(2L);

        assertThatThrownBy(() -> jugadorService.eliminar(1L))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("No se puede eliminar: el jugador tiene 2 venta(s). Déjalo INACTIVO.");

        verify(usuarioRepository, never()).delete(any());
    }

    @Test
    @DisplayName("Un jugador sin ventas si se borra")
    void jugadorSinVentasSeBorra() {
        Usuario frodo = Datos.frodo();
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(frodo));

        jugadorService.eliminar(1L);

        verify(usuarioRepository).delete(frodo);
    }

    @Test
    @DisplayName("El CRUD de jugadores no toca a los mercaderes")
    void unMercaderNoEsUnJugador() {
        when(usuarioRepository.findById(8L)).thenReturn(Optional.of(Datos.elrond()));

        assertThatThrownBy(() -> jugadorService.eliminar(8L))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessage("Jugador inexistente.");
    }

    // ---------- MERCADERES ----------

    @Test
    @DisplayName("No se puede inactivar al único ADMINISTRADOR activo")
    void noSeInactivaAlUnicoAdministrador() {
        when(usuarioRepository.findById(8L)).thenReturn(Optional.of(Datos.elrond()));
        when(usuarioRepository.countByRolAndEstadoAndUsuarioIdNot(Rol.ADMINISTRADOR, Estado.ACTIVO, 8L)).thenReturn(0L);

        assertThatThrownBy(() -> mercaderService.actualizar(8L,
                new MercaderUpdateRequest(null, null, null, "INACTIVO", null)))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("No puedes dejar el reino sin ningún ADMINISTRADOR activo.");
    }

    @Test
    @DisplayName("Tampoco se le puede bajar el cargo al único ADMINISTRADOR")
    void noSeDegradaAlUnicoAdministrador() {
        when(usuarioRepository.findById(8L)).thenReturn(Optional.of(Datos.elrond()));
        when(usuarioRepository.countByRolAndEstadoAndUsuarioIdNot(Rol.ADMINISTRADOR, Estado.ACTIVO, 8L)).thenReturn(0L);

        assertThatThrownBy(() -> mercaderService.actualizar(8L,
                new MercaderUpdateRequest(null, null, "VENDEDOR", null, null)))
                .isInstanceOf(ReglaNegocioException.class);
    }

    @Test
    @DisplayName("Con otro ADMINISTRADOR activo, si se puede inactivar a uno")
    void conOtroAdministradorSiSePuede() {
        Usuario elrond = Datos.elrond();
        when(usuarioRepository.findById(8L)).thenReturn(Optional.of(elrond));
        when(usuarioRepository.countByRolAndEstadoAndUsuarioIdNot(Rol.ADMINISTRADOR, Estado.ACTIVO, 8L)).thenReturn(1L);

        mercaderService.actualizar(8L, new MercaderUpdateRequest(null, null, null, "INACTIVO", null));

        assertThat(elrond.getEstado()).isEqualTo(Estado.INACTIVO);
    }

    @Test
    @DisplayName("Inactivar a un VENDEDOR si se puede")
    void inactivarVendedor() {
        Usuario cebadilla = Datos.cebadilla();
        when(usuarioRepository.findById(7L)).thenReturn(Optional.of(cebadilla));

        mercaderService.actualizar(7L, new MercaderUpdateRequest(null, null, null, "INACTIVO", null));

        assertThat(cebadilla.getEstado()).isEqualTo(Estado.INACTIVO);
    }

    @Test
    @DisplayName("Regla 9: un mercader que atendió ventas no se borra")
    void mercaderConVentasNoSeBorra() {
        when(usuarioRepository.findById(7L)).thenReturn(Optional.of(Datos.cebadilla()));
        when(ventaRepository.countByMercaderUsuarioId(7L)).thenReturn(3L);

        assertThatThrownBy(() -> mercaderService.eliminar(7L))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessage("No se puede eliminar: el mercader atendió 3 venta(s). Déjalo INACTIVO.");
    }
}
