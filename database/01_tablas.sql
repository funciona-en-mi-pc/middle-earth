-- =====================================================================
-- MIDDLE-EARTH: THE LOST AGE
-- 01_tablas.sql — La estructura de la base de datos (MySQL 8)
-- ---------------------------------------------------------------------
-- Es el script Oracle de la etapa 1 (tienda_tierra_media.sql) llevado
-- a MySQL para la etapa 3. MySQL lo ejecuta solo la PRIMERA vez que
-- arranca el contenedor, porque la carpeta database/ esta montada en
-- /docker-entrypoint-initdb.d (ver docker-compose.yml).
--
-- QUE CAMBIO RESPECTO AL SCRIPT DE ORACLE
--   1. JUGADOR y MERCADER se unen en USUARIO, con un campo `rol`.
--      El Anexo 1 de la evaluacion 3 pide tres roles (ADMINISTRADOR,
--      VENDEDOR, CLIENTE) y un login unico con JWT. Con una sola
--      tabla, Spring Security busca el correo en un solo lugar.
--        JUGADOR  ..... USUARIO con rol CLIENTE (usa nivel y raza_id)
--        MERCADER ..... USUARIO con rol ADMINISTRADOR o VENDEDOR
--   2. Las secuencias (SEQ_x.NEXTVAL) pasan a ser AUTO_INCREMENT.
--   3. Los paquetes PL/SQL y el trigger de auditoria ya no viven en
--      la base: esa logica esta en los @Service de Spring Boot.
--   4. password guarda un hash BCrypt (60 caracteres), nunca la clave.
--
-- Los CHECK se mantienen: aunque el backend ya valida, la base de
-- datos es la ultima linea de defensa.
-- =====================================================================

CREATE TABLE RAZA (
    raza_id BIGINT       AUTO_INCREMENT PRIMARY KEY,
    nombre  VARCHAR(30)  NOT NULL,
    CONSTRAINT uq_raza_nombre UNIQUE (nombre)
);

-- Todas las personas del reino. nivel y raza_id solo se usan
-- cuando el rol es CLIENTE (el jugador que compra).
CREATE TABLE USUARIO (
    usuario_id BIGINT       AUTO_INCREMENT PRIMARY KEY,
    nombre     VARCHAR(100) NOT NULL,
    email      VARCHAR(120) NOT NULL,
    password   VARCHAR(60)  NOT NULL,
    rol        VARCHAR(15)  NOT NULL,
    estado     VARCHAR(10)  NOT NULL DEFAULT 'ACTIVO',
    nivel      INT,
    raza_id    BIGINT,
    CONSTRAINT uq_usuario_email UNIQUE (email),
    CONSTRAINT fk_usuario_raza FOREIGN KEY (raza_id) REFERENCES RAZA(raza_id),
    CONSTRAINT ck_usuario_rol CHECK (rol IN ('ADMINISTRADOR','VENDEDOR','CLIENTE')),
    CONSTRAINT ck_usuario_estado CHECK (estado IN ('ACTIVO','INACTIVO')),
    CONSTRAINT ck_usuario_nivel CHECK (nivel IS NULL OR nivel > 0)
);

CREATE TABLE CATEGORIA (
    categoria_id BIGINT      AUTO_INCREMENT PRIMARY KEY,
    nombre       VARCHAR(60) NOT NULL,
    CONSTRAINT uq_categoria_nombre UNIQUE (nombre)
);

-- Equipamiento a la venta. El precio esta en monedas de oro.
CREATE TABLE PRODUCTO (
    producto_id     BIGINT       AUTO_INCREMENT PRIMARY KEY,
    categoria_id    BIGINT       NOT NULL,
    nombre          VARCHAR(100) NOT NULL,
    precio          INT          NOT NULL,
    stock           INT          NOT NULL DEFAULT 0,
    nivel_requerido INT          NOT NULL DEFAULT 1,
    estado          VARCHAR(10)  NOT NULL DEFAULT 'ACTIVO',
    imagen          VARCHAR(60),
    CONSTRAINT fk_producto_categoria FOREIGN KEY (categoria_id) REFERENCES CATEGORIA(categoria_id),
    CONSTRAINT ck_producto_precio CHECK (precio > 0),
    CONSTRAINT ck_producto_stock CHECK (stock >= 0),
    CONSTRAINT ck_producto_nivel CHECK (nivel_requerido > 0),
    CONSTRAINT ck_producto_estado CHECK (estado IN ('ACTIVO','INACTIVO'))
);

-- Equivale a BOLETA en el modelo propuesto por el Anexo.
-- Siempre compra un jugador y siempre atiende un mercader.
-- AUTO_INCREMENT = 1001: igual que SEQ_VENTA START WITH 1001.
CREATE TABLE VENTA (
    venta_id    BIGINT      AUTO_INCREMENT PRIMARY KEY,
    jugador_id  BIGINT      NOT NULL,
    mercader_id BIGINT      NOT NULL,
    fecha_venta DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    estado      VARCHAR(12) NOT NULL DEFAULT 'ABIERTA',
    CONSTRAINT fk_venta_jugador FOREIGN KEY (jugador_id) REFERENCES USUARIO(usuario_id),
    CONSTRAINT fk_venta_mercader FOREIGN KEY (mercader_id) REFERENCES USUARIO(usuario_id),
    CONSTRAINT ck_venta_estado CHECK (estado IN ('ABIERTA','CONFIRMADA','ANULADA'))
) AUTO_INCREMENT = 1001;

-- Equivale a DETALLE_BOLETA. precio_unitario guarda el precio del
-- dia de la venta (regla 8): si manana sube, esta linea no cambia.
CREATE TABLE DETALLE_VENTA (
    detalle_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    venta_id        BIGINT NOT NULL,
    producto_id     BIGINT NOT NULL,
    cantidad        INT    NOT NULL,
    precio_unitario INT    NOT NULL,
    CONSTRAINT fk_detalle_venta FOREIGN KEY (venta_id) REFERENCES VENTA(venta_id),
    CONSTRAINT fk_detalle_producto FOREIGN KEY (producto_id) REFERENCES PRODUCTO(producto_id),
    CONSTRAINT ck_detalle_cantidad CHECK (cantidad > 0),
    CONSTRAINT ck_detalle_precio CHECK (precio_unitario > 0)
);

-- Historial de stock: cada ENTRADA o SALIDA queda registrada aqui.
CREATE TABLE MOVIMIENTO_STOCK (
    movimiento_id    BIGINT       AUTO_INCREMENT PRIMARY KEY,
    producto_id      BIGINT       NOT NULL,
    fecha_movimiento DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    tipo_movimiento  VARCHAR(10)  NOT NULL,
    cantidad         INT          NOT NULL,
    venta_id         BIGINT,
    observacion      VARCHAR(200),
    CONSTRAINT fk_mov_producto FOREIGN KEY (producto_id) REFERENCES PRODUCTO(producto_id),
    CONSTRAINT fk_mov_venta FOREIGN KEY (venta_id) REFERENCES VENTA(venta_id),
    CONSTRAINT ck_mov_tipo CHECK (tipo_movimiento IN ('ENTRADA','SALIDA')),
    CONSTRAINT ck_mov_cantidad CHECK (cantidad > 0)
);

-- Auditoria de cambios de precio y estado. En Oracle la llenaba el
-- trigger TR_AUDITAR_PRODUCTO; ahora la llena ProductoService.
-- usuario_bd guarda el correo de quien hizo el cambio.
CREATE TABLE AUDITORIA_PRODUCTO (
    auditoria_id     BIGINT       AUTO_INCREMENT PRIMARY KEY,
    producto_id      BIGINT       NOT NULL,
    fecha_cambio     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    usuario_bd       VARCHAR(128) NOT NULL,
    campo_modificado VARCHAR(30)  NOT NULL,
    valor_anterior   VARCHAR(100),
    valor_nuevo      VARCHAR(100),
    CONSTRAINT fk_auditoria_producto FOREIGN KEY (producto_id) REFERENCES PRODUCTO(producto_id) ON DELETE CASCADE
);
