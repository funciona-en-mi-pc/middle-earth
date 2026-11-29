package com.middleearth.tienda;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

/* =========================================================
   MIDDLE-EARTH: THE LOST AGE — backend de la etapa 3
   ---------------------------------------------------------
   El punto de entrada. @SpringBootApplication le dice a Spring
   que busque en este paquete (y los de abajo) los
   controladores, servicios, repositorios y la configuracion.

   COMO SE REPARTE EL CODIGO (las mismas capas del frontend)
     controller ... recibe la peticion HTTP y devuelve JSON
     service ...... las reglas de negocio (las 10 del SQL)
     repository ... habla con la base de datos (JPA)
     entity ....... una clase por tabla
     dto .......... la forma del JSON que entra y sale
     security ..... el login, el token JWT y los roles
     exception .... los errores y su codigo HTTP

   Se excluye UserDetailsServiceAutoConfiguration porque el
   login es propio (AuthService + JWT): sin esto, Spring crea
   un usuario "user" con una clave al azar que nadie usa.
   ========================================================= */
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class TiendaApplication {

    public static void main(String[] args) {
        SpringApplication.run(TiendaApplication.class, args);
    }
}
