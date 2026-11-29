package com.middleearth.tienda.security;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.middleearth.tienda.entity.Usuario;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/* =========================================================
   JwtService — fabrica y revisa los tokens
   ---------------------------------------------------------
   QUE ES UN JWT
   Un texto con tres partes separadas por puntos:

     cabecera . datos . firma

   Los DATOS no van cifrados (cualquiera puede leerlos), pero
   la FIRMA se calcula con una clave que solo conoce el
   servidor. Si alguien cambia un dato (por ejemplo su rol),
   la firma deja de calzar y el token se rechaza.

   QUE GUARDAMOS DENTRO
     sub ... el id del usuario
     rol ... su rol al momento de entrar
     iat ... cuando se emitio
     exp ... cuando vence

   POR QUE NO HAY SESION EN EL SERVIDOR
   El servidor no recuerda quien entro: cada peticion trae su
   token y con eso basta. A eso se le llama "stateless".
   ========================================================= */
@Service
public class JwtService {

    private final SecretKey clave;
    private final Duration duracion;

    public JwtService(@Value("${jwt.secret}") String secreto,
                      @Value("${jwt.expiration-minutes}") long minutos) {
        /* HS256 pide una clave de al menos 32 bytes. Si es mas
           corta, la aplicacion no arranca: mejor que firmar mal. */
        this.clave = Keys.hmacShaKeyFor(secreto.getBytes(StandardCharsets.UTF_8));
        this.duracion = Duration.ofMinutes(minutos);
    }

    public String generarToken(Usuario usuario) {
        Instant ahora = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(usuario.getUsuarioId()))
                .claim("rol", usuario.getRol().name())
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(ahora.plus(duracion)))
                .signWith(clave)
                .compact();
    }

    /* Devuelve el id del usuario, o null si el token esta
       vencido, mal firmado o roto. parseSignedClaims revisa la
       firma y el vencimiento, y lanza JwtException si algo falla. */
    public Long leerUsuarioId(String token) {
        try {
            Claims datos = Jwts.parser()
                    .verifyWith(clave)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return Long.valueOf(datos.getSubject());
        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }
}
