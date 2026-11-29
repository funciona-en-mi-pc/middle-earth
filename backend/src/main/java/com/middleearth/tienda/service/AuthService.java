package com.middleearth.tienda.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.middleearth.tienda.dto.AuthResponse;
import com.middleearth.tienda.dto.LoginRequest;
import com.middleearth.tienda.dto.UsuarioSesion;
import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.exception.CredencialesInvalidasException;
import com.middleearth.tienda.repository.UsuarioRepository;
import com.middleearth.tienda.security.JwtService;

import lombok.RequiredArgsConstructor;

/* =========================================================
   AuthService — quien entra al reino
   ---------------------------------------------------------
   Es el authService.js de la etapa 2, ahora en el servidor.

   EL LOGIN, PASO A PASO
     1. Se busca el correo (sin distinguir mayusculas).
     2. Se compara la clave con el hash BCrypt guardado.
     3. Se revisa que la cuenta este ACTIVA (regla 1).
     4. Se fabrica el token JWT y se devuelve con el usuario.

   EL MISMO MENSAJE SI FALLA EL CORREO O LA CLAVE
   Si dijeramos "ese correo no existe" estariamos revelando
   que cuentas hay. Cuando la cuenta esta inactiva si se dice
   el motivo: son los errores -20005 y -20006 del SQL.
   ========================================================= */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest datos) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(datos.email().trim())
                .filter(u -> passwordEncoder.matches(datos.password(), u.getPassword()))
                .orElseThrow(() -> new CredencialesInvalidasException("Correo o contraseña incorrectos."));

        if (!usuario.estaActivo()) {
            throw new CredencialesInvalidasException(usuario.esCliente()
                    ? "Jugador inexistente o inactivo."
                    : "Mercader inexistente o inactivo.");
        }

        return responder(usuario);
    }

    /* RENOVAR: quien todavia tiene un token valido recibe uno
       nuevo, con la fecha de vencimiento corrida. El frontend lo
       pide al abrir la pagina: asi la sesion sigue viva mientras
       se use, y de paso trae los datos frescos del usuario (por
       ejemplo, si le subieron el nivel desde el panel). */
    @Transactional(readOnly = true)
    public AuthResponse renovar(Long usuarioId) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .filter(Usuario::estaActivo)
                .orElseThrow(() -> new CredencialesInvalidasException("La sesión ya no es válida."));

        return responder(usuario);
    }

    private AuthResponse responder(Usuario usuario) {
        return new AuthResponse(jwtService.generarToken(usuario), UsuarioSesion.de(usuario));
    }
}
