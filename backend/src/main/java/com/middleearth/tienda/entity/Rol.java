package com.middleearth.tienda.entity;

/* Los tres roles que pide el Anexo 1 de la evaluacion 3.
     ADMINISTRADOR ... acceso total al sistema
     VENDEDOR ........ solo ve productos y pedidos
     CLIENTE ......... el jugador: solo la tienda */
public enum Rol {
    ADMINISTRADOR,
    VENDEDOR,
    CLIENTE
}
