package com.middleearth.tienda.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.middleearth.tienda.Datos;
import com.middleearth.tienda.dto.AuthResponse;
import com.middleearth.tienda.dto.LoginRequest;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.exception.CredencialesInvalidasException;
import com.middleearth.tienda.repository.UsuarioRepository;
import com.middleearth.tienda.service.AuthService;

/* Pruebas del login y de los tokens JWT. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AuthYJwtTest {

    static final String CLAVE = "UnaClaveDePruebaDeAlMenosTreintaYDosBytes!!";

    @Mock UsuarioRepository usuarioRepository;

    PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);
    JwtService jwtService = new JwtService(CLAVE, 5);
    AuthService authService;

    Usuario frodo = Datos.frodo();

    @BeforeEach
    void preparar() {
        authService = new AuthService(usuarioRepository, passwordEncoder, jwtService);

        frodo.setPassword(passwordEncoder.encode("frodo123"));
        when(usuarioRepository.findByEmailIgnoreCase("frodo@reino.me")).thenReturn(Optional.of(frodo));
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(frodo));
    }

    // ---------- LOGIN ----------

    @Test
    @DisplayName("Con correo y clave correctos devuelve el token y el usuario, sin la clave")
    void loginCorrecto() {
        AuthResponse respuesta = authService.login(new LoginRequest(" frodo@reino.me ", "frodo123"));

        assertThat(respuesta.usuario().nombre()).isEqualTo("Frodo");
        assertThat(respuesta.usuario().tipo()).isEqualTo("JUGADOR");
        assertThat(respuesta.usuario().nivel()).isEqualTo(5);
        assertThat(jwtService.leerUsuarioId(respuesta.token())).isEqualTo(1L);
    }

    @Test
    @DisplayName("Un mercader entra con tipo MERCADER y su cargo")
    void loginDeMercader() {
        Usuario elrond = Datos.elrond();
        elrond.setPassword(passwordEncoder.encode("elrond123"));
        when(usuarioRepository.findByEmailIgnoreCase("elrond@reino.me")).thenReturn(Optional.of(elrond));

        AuthResponse respuesta = authService.login(new LoginRequest("elrond@reino.me", "elrond123"));

        assertThat(respuesta.usuario().tipo()).isEqualTo("MERCADER");
        assertThat(respuesta.usuario().cargo()).isEqualTo("ADMINISTRADOR");
        assertThat(respuesta.usuario().nivel()).isNull();
    }

    @Test
    @DisplayName("Clave incorrecta y correo inexistente dan el MISMO mensaje")
    void mismoMensajeParaCorreoYClave() {
        when(usuarioRepository.findByEmailIgnoreCase("nadie@reino.me")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("frodo@reino.me", "mala")))
                .isInstanceOf(CredencialesInvalidasException.class)
                .hasMessage("Correo o contraseña incorrectos.");
        assertThatThrownBy(() -> authService.login(new LoginRequest("nadie@reino.me", "frodo123")))
                .isInstanceOf(CredencialesInvalidasException.class)
                .hasMessage("Correo o contraseña incorrectos.");
    }

    @Test
    @DisplayName("Regla 1: una cuenta INACTIVA no entra, aunque la clave sea correcta")
    void cuentaInactiva() {
        frodo.setEstado(Estado.INACTIVO);

        assertThatThrownBy(() -> authService.login(new LoginRequest("frodo@reino.me", "frodo123")))
                .isInstanceOf(CredencialesInvalidasException.class)
                .hasMessage("Jugador inexistente o inactivo.");
    }

    @Test
    @DisplayName("Renovar entrega un token nuevo y válido")
    void renovar() {
        AuthResponse respuesta = authService.renovar(1L);

        assertThat(jwtService.leerUsuarioId(respuesta.token())).isEqualTo(1L);
    }

    @Test
    @DisplayName("No se renueva la sesión de una cuenta que fue inactivada")
    void noSeRenuevaUnaCuentaInactiva() {
        frodo.setEstado(Estado.INACTIVO);

        assertThatThrownBy(() -> authService.renovar(1L))
                .isInstanceOf(CredencialesInvalidasException.class);
    }

    // ---------- TOKENS ----------

    @Test
    @DisplayName("Un token adulterado se rechaza: la firma ya no calza")
    void tokenAdulterado() {
        String token = jwtService.generarToken(frodo);
        String adulterado = token.substring(0, token.length() - 3) + "abc";

        assertThat(jwtService.leerUsuarioId(adulterado)).isNull();
        assertThat(jwtService.leerUsuarioId("esto.no.es-un-token")).isNull();
    }

    @Test
    @DisplayName("Un token firmado con otra clave se rechaza")
    void tokenDeOtraClave() {
        JwtService impostor = new JwtService("OtraClaveDistintaDeAlMenosTreintaYDosBytes!", 5);

        assertThat(jwtService.leerUsuarioId(impostor.generarToken(frodo))).isNull();
    }

    @Test
    @DisplayName("Un token vencido se rechaza")
    void tokenVencido() {
        JwtService yaVencido = new JwtService(CLAVE, -1);   // vencio hace un minuto

        assertThat(jwtService.leerUsuarioId(yaVencido.generarToken(frodo))).isNull();
    }
}
