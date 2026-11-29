package com.middleearth.tienda.entity;

/* Estado de un usuario o de un producto. No se borra lo que
   tiene historial: se deja INACTIVO (regla 9). */
public enum Estado {
    ACTIVO,
    INACTIVO
}
