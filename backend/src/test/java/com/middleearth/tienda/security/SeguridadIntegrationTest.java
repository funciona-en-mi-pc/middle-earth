package com.middleearth.tienda.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.middleearth.tienda.entity.Categoria;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.Producto;
import com.middleearth.tienda.entity.Raza;
import com.middleearth.tienda.entity.Rol;
import com.middleearth.tienda.entity.Usuario;
import com.middleearth.tienda.repository.CategoriaRepository;
import com.middleearth.tienda.repository.ProductoRepository;
import com.middleearth.tienda.repository.RazaRepository;
import com.middleearth.tienda.repository.UsuarioRepository;

/* =========================================================
   Prueba de INTEGRACION de la seguridad
   ---------------------------------------------------------
   A diferencia de las demas, esta levanta la aplicacion
   completa (@SpringBootTest) contra una base H2 en memoria y
   le hace peticiones HTTP de verdad con MockMvc. Asi se prueba
   la cadena entera: filtro JWT -> SecurityConfig ->
   @PreAuthorize -> controlador -> servicio -> base de datos.

   @Transactional: al terminar cada prueba se deshace todo lo
   que guardo, y la siguiente parte de cero.
   ========================================================= */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SeguridadIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired UsuarioRepository usuarioRepository;
    @Autowired RazaRepository razaRepository;
    @Autowired CategoriaRepository categoriaRepository;
    @Autowired ProductoRepository productoRepository;
    @Autowired PasswordEncoder passwordEncoder;

    Long lembasId;
    Long bastonId;

    @BeforeEach
    void sembrar() {
        Raza hobbit = new Raza();
        hobbit.setNombre("Hobbit");
        razaRepository.save(hobbit);

        Categoria pociones = new Categoria();
        pociones.setNombre("Pociones");
        categoriaRepository.save(pociones);

        crearUsuario("Frodo", "frodo@comarca.me", "frodo123", Rol.CLIENTE, 5, hobbit);
        crearUsuario("Cebadilla", "cebadilla@pony.me", "cebadilla1", Rol.VENDEDOR, null, null);
        crearUsuario("Elrond", "elrond@rivendel.me", "elrond123", Rol.ADMINISTRADOR, null, null);

        lembasId = crearProducto(pociones, "Lembas", 50, 40, 1);
        bastonId = crearProducto(pociones, "Bastón de Mago", 3500, 4, 40);
    }

    private void crearUsuario(String nombre, String email, String clave, Rol rol, Integer nivel, Raza raza) {
        Usuario u = new Usuario();
        u.setNombre(nombre);
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(clave));
        u.setRol(rol);
        u.setEstado(Estado.ACTIVO);
        u.setNivel(nivel);
        u.setRaza(raza);
        usuarioRepository.save(u);
    }

    private Long crearProducto(Categoria categoria, String nombre, int precio, int stock, int nivel) {
        Producto p = new Producto();
        p.setCategoria(categoria);
        p.setNombre(nombre);
        p.setPrecio(precio);
        p.setStock(stock);
        p.setNivelRequerido(nivel);
        return productoRepository.save(p).getProductoId();
    }

    /* Hace login de verdad y devuelve la cabecera Authorization. */
    private String entrar(String email, String clave) throws Exception {
        String respuesta = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + clave + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        return "Bearer " + json.readTree(respuesta).get("token").asText();
    }

    // ---------- LO PUBLICO ----------

    @Test
    @DisplayName("El catálogo es público: se ve sin iniciar sesión")
    void catalogoPublico() throws Exception {
        mvc.perform(get("/api/v1/productos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    @DisplayName("El registro es público y devuelve 201")
    void registroPublico() throws Exception {
        Long razaId = razaRepository.findAll().get(0).getRazaId();

        mvc.perform(post("/api/v1/jugadores")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Sam\",\"email\":\"sam@comarca.me\",\"razaId\":" + razaId + ",\"password\":\"papas1\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nivel").value(1))
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    @DisplayName("Un registro con datos invalidos responde 400 con su mensaje")
    void registroInvalido() throws Exception {
        mvc.perform(post("/api/v1/jugadores")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Sam\",\"email\":\"sam@comarca.me\",\"razaId\":1,\"password\":\"abc\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje").value("La contraseña debe tener entre 4 y 10 caracteres."));
    }

    // ---------- 401: SIN SESION ----------

    @Test
    @DisplayName("Sin token, una ruta protegida responde 401")
    void sinTokenEs401() throws Exception {
        mvc.perform(get("/api/v1/carrito"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensaje").value("Inicia sesión para continuar."));
    }

    @Test
    @DisplayName("Con un token inventado, también 401")
    void tokenInventadoEs401() throws Exception {
        mvc.perform(get("/api/v1/ventas").header("Authorization", "Bearer token.inventado.aqui"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Con la clave equivocada, el login responde 401")
    void loginIncorrecto() throws Exception {
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"frodo@comarca.me\",\"password\":\"mala\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensaje").value("Correo o contraseña incorrectos."));
    }

    // ---------- 403: CON SESION, SIN PERMISO ----------

    @Test
    @DisplayName("CLIENTE: usa su carrito, pero no entra al panel (403)")
    void permisosDelCliente() throws Exception {
        String frodo = entrar("frodo@comarca.me", "frodo123");

        mvc.perform(get("/api/v1/carrito").header("Authorization", frodo))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/ventas/mias").header("Authorization", frodo))
                .andExpect(status().isOk());

        mvc.perform(get("/api/v1/ventas").header("Authorization", frodo))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/jugadores").header("Authorization", frodo))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("VENDEDOR: ve productos y pedidos, y nada más (Anexo 1)")
    void permisosDelVendedor() throws Exception {
        String vendedor = entrar("cebadilla@pony.me", "cebadilla1");

        mvc.perform(get("/api/v1/productos").header("Authorization", vendedor))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/ventas").header("Authorization", vendedor))
                .andExpect(status().isOk());

        mvc.perform(put("/api/v1/productos/" + lembasId).header("Authorization", vendedor)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"precio\":1}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/mercaderes").header("Authorization", vendedor))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/movimientos").header("Authorization", vendedor))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/carrito").header("Authorization", vendedor))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("ADMINISTRADOR: acceso total al panel")
    void permisosDelAdministrador() throws Exception {
        String admin = entrar("elrond@rivendel.me", "elrond123");

        mvc.perform(get("/api/v1/jugadores").header("Authorization", admin)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/mercaderes").header("Authorization", admin)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/movimientos").header("Authorization", admin)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/auditoria").header("Authorization", admin)).andExpect(status().isOk());

        mvc.perform(put("/api/v1/productos/" + lembasId).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"precio\":60}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.precio").value(60));
    }

    // ---------- LA COMPRA COMPLETA, DE PUNTA A PUNTA ----------

    @Test
    @DisplayName("Frodo compra Lembas: carrito -> confirmar -> mis pedidos, y el stock baja")
    void compraCompleta() throws Exception {
        String frodo = entrar("frodo@comarca.me", "frodo123");

        mvc.perform(post("/api/v1/carrito/productos").header("Authorization", frodo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productoId\":" + lembasId + ",\"cantidad\":2}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("ABIERTA"))
                .andExpect(jsonPath("$.total").value(100));

        mvc.perform(post("/api/v1/carrito/confirmar").header("Authorization", frodo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CONFIRMADA"));

        mvc.perform(get("/api/v1/ventas/mias").header("Authorization", frodo))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/v1/productos/" + lembasId))
                .andExpect(jsonPath("$.stock").value(38));
    }

    @Test
    @DisplayName("Regla 3 por HTTP: a Frodo no le alcanza el nivel para el Bastón (409)")
    void nivelInsuficientePorHttp() throws Exception {
        String frodo = entrar("frodo@comarca.me", "frodo123");

        mvc.perform(post("/api/v1/carrito/productos").header("Authorization", frodo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productoId\":" + bastonId + ",\"cantidad\":1}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensaje").value("Nivel insuficiente. Nivel del jugador: 5, nivel requerido: 40"));
    }

    @Test
    @DisplayName("Una cuenta inactivada pierde el acceso aunque su token siga vigente")
    void cuentaInactivadaPierdeElAcceso() throws Exception {
        String frodo = entrar("frodo@comarca.me", "frodo123");

        Usuario cuenta = usuarioRepository.findByEmailIgnoreCase("frodo@comarca.me").orElseThrow();
        cuenta.setEstado(Estado.INACTIVO);
        usuarioRepository.saveAndFlush(cuenta);

        mvc.perform(get("/api/v1/carrito").header("Authorization", frodo))
                .andExpect(status().isUnauthorized());
    }
}
