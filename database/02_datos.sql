-- =====================================================================
-- MIDDLE-EARTH: THE LOST AGE
-- 02_datos.sql — Los datos de arranque
-- ---------------------------------------------------------------------
-- Los mismos datos de prueba de la seccion 3 del script de Oracle y
-- del antiguo frontend/src/data/datosIniciales.js: mismos nombres,
-- mismos precios y mismo stock.
--
-- LAS CONTRASENAS
-- La columna guarda el hash BCrypt, no la clave. La clave de cada
-- cuenta esta en el comentario de su fila (y en el README) porque
-- son cuentas de demostracion. Un hash BCrypt empieza con:
--     $2a$ ... el algoritmo
--     10$ .... el costo: 2^10 vueltas, para que probar claves sea lento
-- y despues vienen la sal y el hash. Por la sal, la misma clave da
-- un hash distinto cada vez.
--
-- LOS ID
-- Los jugadores conservan sus ID de siempre (1 a 6). Los mercaderes,
-- que antes tenian tabla propia, quedan a continuacion (7 a 10).
-- =====================================================================

-- Las tildes y la ñ llegan bien solo si el cliente habla utf8mb4.
SET NAMES utf8mb4;

INSERT INTO RAZA (raza_id, nombre) VALUES
    (1, 'Hobbit'),
    (2, 'Elfo'),
    (3, 'Enano'),
    (4, 'Humano'),
    (5, 'Mago');

INSERT INTO CATEGORIA (categoria_id, nombre) VALUES
    (1, 'Armas'),
    (2, 'Armaduras'),
    (3, 'Pociones'),
    (4, 'Accesorios');

-- JUGADORES (rol CLIENTE). Boromir esta INACTIVO a proposito: sirve
-- para probar el rechazo "Jugador inexistente o inactivo" (regla 1).
INSERT INTO USUARIO (usuario_id, nombre, email, password, rol, estado, nivel, raza_id) VALUES
    (1, 'Frodo Bolsón', 'frodo@comarca.me',       '$2a$10$GBYfBLNejj.DdgFwnzkJKOzwJd5P9oNCauTcDPM7sh2nEZegfr7Ry', 'CLIENTE', 'ACTIVO',    5, 1),  -- frodo123
    (2, 'Legolas',      'legolas@bosqueverde.me', '$2a$10$JpXj7YNWYkPcnRlx4Z.xceVlpUkcffMykI7rFstoQiA77ZycfvxbK', 'CLIENTE', 'ACTIVO',   20, 2),  -- legolas123
    (3, 'Gimli',        'gimli@erebor.me',        '$2a$10$AqUR.I4isMQrrC9410p2FOyI2D9T/vi5GBa1J2kJ6HNnuTyQd1B.i', 'CLIENTE', 'ACTIVO',   18, 3),  -- gimli123
    (4, 'Aragorn',      'aragorn@gondor.me',      '$2a$10$YO.2pFiVZ/zcGFTuTxWTF.9JZsOEvuc3mXxgPBLsFq2olxGAHviVG', 'CLIENTE', 'ACTIVO',   25, 4),  -- aragorn123
    (5, 'Gandalf',      'gandalf@istari.me',      '$2a$10$SR/hZASk0GD9Cmco8LmVkO2hoYvrCLvoU0PFcMfnARzoYhSxbErgq', 'CLIENTE', 'ACTIVO',   50, 5),  -- gandalf123
    (6, 'Boromir',      'boromir@gondor.me',      '$2a$10$t6fCgRBgw0esbopgxhXZsOsjsdl.N7tawW8sAX0KvOKGs9cd3poxO', 'CLIENTE', 'INACTIVO', 22, 4);  -- boromir123

-- MERCADERES (roles VENDEDOR y ADMINISTRADOR). Grima esta INACTIVO.
-- Grimbold era HERRERO en la etapa 2: el Anexo 1 de la etapa 3 solo
-- define tres roles, asi que pasa a VENDEDOR.
-- Cebadilla es el primer VENDEDOR activo: atiende las ventas de la tienda.
INSERT INTO USUARIO (usuario_id, nombre, email, password, rol, estado) VALUES
    (7,  'Cebadilla Mantecona',       'cebadilla@pony.me',  '$2a$10$TvlIi9WDHW9h1VIrhDraKuqYwsm4pkYUxf73d5OHXDpr9mqqtAZRK', 'VENDEDOR',      'ACTIVO'),    -- cebadilla1
    (8,  'Elrond',                    'elrond@rivendel.me', '$2a$10$BXu4DljMwa5YzJNQf6G3fesNMI2NlBEUtw/Sv0FwohMjgU2pHFkMC', 'ADMINISTRADOR', 'ACTIVO'),    -- elrond123
    (9,  'Grimbold Martillo',         'grimbold@erebor.me', '$2a$10$ZWa.RRGKfD2bZLsRNe94c.MJSrHoKAXGxorZjBqQ9diDBH7Qao/KW', 'VENDEDOR',      'ACTIVO'),    -- grimbold1
    (10, 'Grima Lengua de Serpiente', 'grima@isengard.me',  '$2a$10$dQcQKS2JgWb1sKOhN1D/B.bvrXV8qcIaSRsOt3q4xjuPsGYGWMxH.', 'VENDEDOR',      'INACTIVO');  -- grima123

-- PRODUCTOS. Los niveles y el stock estan elegidos para poder mostrar
-- las reglas: la Cota de Mithril tiene poco stock (regla 2) y el
-- Baston de Mago pide nivel 40 (regla 3).
INSERT INTO PRODUCTO (producto_id, categoria_id, nombre, precio, stock, nivel_requerido, estado, imagen) VALUES
    (1, 1, 'Espada Dardo',          1500,  5,  5, 'ACTIVO', '1.jpg'),
    (2, 1, 'Arco de los Galadhrim', 2200,  8, 20, 'ACTIVO', '2.jpg'),
    (3, 1, 'Hacha Enana',           1800, 10, 15, 'ACTIVO', '3.jpg'),
    (4, 2, 'Cota de Mithril',       5000,  3, 15, 'ACTIVO', '4.jpg'),
    (5, 2, 'Capa Élfica',            900, 12, 10, 'ACTIVO', '5.jpg'),
    (6, 3, 'Lembas',                  50, 40,  1, 'ACTIVO', '6.jpg'),
    (7, 3, 'Miruvor',                120, 25,  1, 'ACTIVO', '7.jpg'),
    (8, 4, 'Bastón de Mago',        3500,  4, 40, 'ACTIVO', '8.jpg');

-- VENTA, DETALLE_VENTA, MOVIMIENTO_STOCK y AUDITORIA_PRODUCTO nacen
-- vacias y se llenan con el uso, igual que en la etapa 2.
