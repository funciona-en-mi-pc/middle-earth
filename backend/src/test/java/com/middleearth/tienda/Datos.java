package com.middleearth.tienda;

import com.middleearth.tienda.entity.Categoria;
import com.middleearth.tienda.entity.Estado;
import com.middleearth.tienda.entity.Producto;
import com.middleearth.tienda.entity.Raza;
import com.middleearth.tienda.entity.Rol;
import com.middleearth.tienda.entity.Usuario;

/* Los personajes y objetos de las pruebas, con los mismos
   valores de database/02_datos.sql. Cada llamada devuelve un
   objeto NUEVO: asi una prueba no le ensucia los datos a otra. */
public final class Datos {

    private Datos() {
    }

    public static Usuario jugador(long id, String nombre, int nivel) {
        Raza raza = new Raza();
        raza.setRazaId(1L);
        raza.setNombre("Hobbit");

        Usuario u = usuario(id, nombre, Rol.CLIENTE);
        u.setNivel(nivel);
        u.setRaza(raza);
        return u;
    }

    public static Usuario usuario(long id, String nombre, Rol rol) {
        Usuario u = new Usuario();
        u.setUsuarioId(id);
        u.setNombre(nombre);
        u.setEmail(nombre.toLowerCase().replace(' ', '.') + "@reino.me");
        u.setPassword("hash");
        u.setRol(rol);
        u.setEstado(Estado.ACTIVO);
        return u;
    }

    public static Usuario frodo() {
        return jugador(1, "Frodo", 5);
    }

    public static Usuario gandalf() {
        return jugador(5, "Gandalf", 50);
    }

    public static Usuario cebadilla() {
        return usuario(7, "Cebadilla", Rol.VENDEDOR);
    }

    public static Usuario elrond() {
        return usuario(8, "Elrond", Rol.ADMINISTRADOR);
    }

    public static Producto producto(long id, String nombre, int precio, int stock, int nivelRequerido) {
        Categoria categoria = new Categoria();
        categoria.setCategoriaId(1L);
        categoria.setNombre("Armas");

        Producto p = new Producto();
        p.setProductoId(id);
        p.setCategoria(categoria);
        p.setNombre(nombre);
        p.setPrecio(precio);
        p.setStock(stock);
        p.setNivelRequerido(nivelRequerido);
        p.setEstado(Estado.ACTIVO);
        p.setImagen(id + ".jpg");
        return p;
    }

    public static Producto lembas() {
        return producto(6, "Lembas", 50, 40, 1);
    }

    public static Producto cotaDeMithril() {
        return producto(4, "Cota de Mithril", 5000, 3, 15);
    }

    public static Producto bastonDeMago() {
        return producto(8, "Bastón de Mago", 3500, 4, 40);
    }
}
