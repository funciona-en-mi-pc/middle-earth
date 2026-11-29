# Especificación de Requisitos de Software (ERS) — Versión 3

**Middle-earth: The Lost Age** — Tienda de equipamiento para un RPG de la Tierra Media
Asignatura DSY1104 · Evaluación Parcial 3 (40%)
Equipo: Javier Vega y José Fierro · Duoc UC, Escuela de Informática y Telecomunicaciones

| | |
|---|---|
| **Versión** | 3.0 (final) |
| **Reemplaza a** | ERS v2.0 (Etapa 2: frontend React sobre `localStorage`) |
| **Estado** | Vigente para la Etapa 3: backend, base de datos, seguridad e integración |
| **Repositorio** | https://github.com/funciona-en-mi-pc/middle-earth |

---

## 1. Introducción

### 1.1 Propósito

Este documento especifica los requisitos de la tienda en línea **Middle-earth: The Lost Age** al cierre de la Etapa 3. Es la versión terminada del ERS: conserva los requisitos de las versiones anteriores y suma lo que pide la Evaluación 3.

- Un backend en **Spring Boot** conectado a una base **MySQL**.
- Una **API REST** versionada y documentada en **Swagger**.
- **Autenticación con JWT** y **autorización por roles**.
- La **integración** del frontend React con esa API.
- El despliegue de las tres capas en **contenedores Docker**.

Está dirigido al docente evaluador y al propio equipo, que lo usa como contrato técnico.

### 1.2 Ámbito

El sistema es una **tienda de equipamiento para un videojuego RPG**: un **jugador** (rol CLIENTE) compra armas, armaduras, pociones y accesorios, y lo atiende un **mercader** (rol VENDEDOR o ADMINISTRADOR).

Lo que el sistema hace:

- Muestra un catálogo público con filtros por categoría y por nivel del jugador.
- Permite registrarse, iniciar sesión y mantener la sesión al recargar la página.
- Permite armar un carrito, pagarlo y consultar el historial de pedidos.
- Ofrece un panel de administración cuyo contenido depende del rol.
- Expone todo lo anterior como una API REST protegida con tokens.

Lo que **no** hace: no hay pasarela de pago real (el pago es simulado) ni envío de correos.

### 1.3 Definiciones y acrónimos

| Término | Significado |
|---|---|
| **Jugador** | Usuario con rol **CLIENTE**. Tiene **nivel** y **raza**. |
| **Mercader** | Usuario con rol **VENDEDOR** o **ADMINISTRADOR**. Su cargo es su rol. |
| **Nivel** | Atributo del jugador. Limita qué productos puede comprar (RN-03). |
| **Venta ABIERTA** | El carrito. No existe una tabla de carrito aparte. |
| **Oro** | La moneda del sistema. Se formatea como `1.500 oro`. |
| **JWT** | JSON Web Token: credencial firmada que el servidor entrega al iniciar sesión y que viaja en cada petición. |
| **DTO** | Data Transfer Object: la forma del JSON que entra y sale de la API. |
| **Swagger / OpenAPI** | Documentación interactiva de la API, generada desde el código. |
| **ERS** | Especificación de Requisitos de Software |
| **RF / RNF / RN** | Requisito Funcional / No Funcional / Regla de Negocio |

### 1.4 Referencias

1. *DSY1104 Evaluación Parcial 3 - Anexo 1 Instrucciones*: requisitos de la entrega, roles y modelo propuesto.
2. *Anexos 2, 3 y 4*: plantillas de documentación de APIs, integración y manual de usuario.
3. `tienda_tierra_media.sql`: script Oracle de la Etapa 1, el origen de las reglas de negocio.
4. `database/01_tablas.sql` y `database/02_datos.sql`: el modelo MySQL vigente.
5. `README.md`: instalación, usuarios de prueba y estructura.
6. Swagger: `http://localhost:8080/swagger-ui.html`.

---

## 2. Descripción general

### 2.1 Perspectiva del producto

Sistema web de tres capas, cada una en su contenedor Docker:

```
 Navegador ──▶ frontend (React + Nginx :8081) ──/api/v1──▶ backend (Spring Boot :8080) ──JDBC──▶ database (MySQL :3307)
```

**La frontera que se planificó en la Etapa 2 se cumplió.** Toda la lectura y escritura de datos del frontend pasaba por `src/services/`. En esta etapa solo cambió el interior de esos services, que dejaron `localStorage` y ahora usan `fetch` contra la API. Las 21 páginas conservaron su estructura.

```
  páginas (React)  ->  services/  ->  localStorage      (Etapa 2)
  páginas (React)  ->  services/  ->  API REST  ->  Spring Boot  ->  MySQL   (Etapa 3)
```

### 2.2 Funciones del producto

| Bloque | Funciones |
|---|---|
| **Catálogo público** | Portada con destacados, catálogo con filtros, categorías, ofertas, detalle de producto |
| **Cuenta** | Registro, inicio y cierre de sesión, renovación del token, perfil |
| **Compra** | Carrito, checkout con datos de entrega y pago, boleta, historial de pedidos |
| **Administración** | Tablero, CRUD de productos, movimientos de stock, ventas, jugadores, mercaderes y auditoría, según el rol |
| **API REST** | 20 rutas versionadas en `/api/v1`, documentadas en Swagger |

### 2.3 Características de los usuarios (roles del Anexo 1)

| Rol | Qué puede hacer |
|---|---|
| **Visitante** | Ver portada, catálogo, categorías, ofertas y detalle. Registrarse. |
| **CLIENTE** | Lo anterior, más carrito, pago, sus pedidos y su perfil. **Solo accede a la tienda.** |
| **VENDEDOR** | Ver la lista y el detalle de los **productos** y de las **órdenes**. Todos los demás accesos **no aparecen** en su vista. |
| **ADMINISTRADOR** | Acceso total: crear, editar y borrar productos, jugadores y mercaderes; reponer stock; anular ventas; consultar la auditoría. |

### 2.4 Restricciones

- **RC-01**: el backend es **Spring Boot**, y la base es relacional (**MySQL 8**, una de las opciones del Anexo 1).
- **RC-02**: las rutas de la API llevan la versión: `/api/v1/...`.
- **RC-03**: la autenticación es **JWT**, sin sesión en el servidor (*stateless*).
- **RC-04**: las contraseñas se guardan como **hash BCrypt**; nunca en texto plano.
- **RC-05**: ninguna página del frontend llama a `fetch` directamente: todo pasa por `services/http.js`.
- **RC-06**: los nombres de los campos JSON van en camelCase, los mismos que usaba el frontend en la Etapa 2.
- **RC-07**: las reglas de negocio viven en el backend. El frontend puede **avisar** antes, pero quien **decide** es el servidor.

### 2.5 Supuestos y dependencias

- El equipo de despliegue tiene **Docker** con Docker Compose. Java, Maven, Node y MySQL corren dentro de los contenedores.
- Los puertos 8080, 8081 y 3307 están libres.
- El pago es simulado: la forma de pago "Pagaré de Isengard" siempre se rechaza, para poder demostrar el camino de error.
- La dirección de entrega se valida y se muestra en la boleta, pero **no se guarda**: la tabla VENTA no tiene esa columna (ver 3.5).

---

## 3. Requisitos específicos

### 3.1 Interfaces externas

**Interfaz de usuario.** React 19 con React Bootstrap 2.10 sobre Bootstrap 5.3, con tema propio. Tipografías Cinzel y Spectral servidas localmente.

**Interfaz de software.**

| Capa | Tecnología |
|---|---|
| Frontend | React 19, React Router 7, Vite 8; servido por Nginx 1.27 |
| Backend | Java 21, Spring Boot 3.5 (Web, Data JPA, Security, Validation), jjwt 0.12, springdoc-openapi 2.8 |
| Base de datos | MySQL 8.0 |
| Contenedores | Docker, Docker Compose |
| Pruebas | Jasmine + Karma (frontend); JUnit 5, Mockito, MockMvc, H2 (backend) |

**Interfaz de comunicaciones.** HTTP con JSON. El navegador habla solo con Nginx, que reenvía `/api/` al backend dentro de la red de Docker. Cada petición protegida lleva la cabecera `Authorization: Bearer <token>`.

### 3.2 Requisitos funcionales

#### Catálogo y navegación

| ID | Requisito | Ruta | Prioridad |
|---|---|---|---|
| RF-01 | La portada muestra cuatro objetos destacados y accesos a las cuatro categorías | `/` | Alta |
| RF-02 | El catálogo lista todos los productos ACTIVOS | `/catalogo` | Alta |
| RF-03 | El catálogo filtra por categoría, y el filtro queda en la URL | `/catalogo?categoria=N` | Alta |
| RF-04 | El jugador con sesión puede filtrar por "lo que puedo usar" según su nivel | `/catalogo` | Media |
| RF-05 | La vista de categorías muestra los cuatro gremios con su recuento y precio mínimo | `/categorias` | Alta |
| RF-06 | La vista de ofertas muestra los productos rebajados, de mayor a menor descuento | `/ofertas` | Alta |
| RF-07 | El detalle de producto muestra la ficha completa y permite agregar al carrito | `/productos/:id` | Alta |
| RF-08 | Una ruta inexistente muestra una página 404 | `*` | Baja |

#### Cuenta de usuario

| ID | Requisito | Ruta | Prioridad |
|---|---|---|---|
| RF-09 | El visitante puede registrarse como jugador. Nace en nivel 1 y ACTIVO | `/registro` | Alta |
| RF-10 | El registro valida nombre, correo, raza, contraseña y su confirmación | `/registro` | Alta |
| RF-11 | Jugadores y mercaderes inician sesión con el mismo formulario | `/login` | Alta |
| RF-12 | Un usuario INACTIVO no puede iniciar sesión | `/login` | Alta |
| RF-13 | El perfil muestra nivel, linaje y compras al jugador; cargo y permisos al mercader | `/perfil` | Media |
| RF-14 | La sesión sobrevive a recargar la página | — | Alta |

#### Compra

| ID | Requisito | Ruta | Prioridad |
|---|---|---|---|
| RF-15 | El carrito muestra las líneas de la venta ABIERTA, con subtotales y total | `/carrito` | Alta |
| RF-16 | Vaciar el carrito anula la venta y devuelve el stock | `/carrito` | Alta |
| RF-17 | El checkout pide nombre, correo, dirección, reino, forma de entrega y forma de pago | `/checkout` | Alta |
| RF-18 | Si hay sesión, nombre y correo se rellenan solos | `/checkout` | Alta |
| RF-19 | El checkout valida los datos antes de cobrar | `/checkout` | Alta |
| RF-20 | Un pago correcto confirma la venta y lleva a la boleta | `/compra-exitosa/:ventaId` | Alta |
| RF-21 | La boleta muestra número de venta, objetos, fecha, total y datos de entrega | `/compra-exitosa/:ventaId` | Alta |
| RF-22 | Un pago rechazado lleva a una vista de error que permite reintentar | `/compra-fallida` | Alta |
| RF-23 | Un pago rechazado deja el carrito y el stock intactos | `/compra-fallida` | Alta |
| RF-24 | El jugador consulta el historial de sus pedidos con su estado | `/mis-pedidos` | Media |

#### Administración

| ID | Requisito | Ruta | Rol | Prioridad |
|---|---|---|---|---|
| RF-25 | El tablero muestra indicadores y stock crítico; al ADMINISTRADOR también los últimos movimientos | `/admin` | ADMIN, VENDEDOR | Alta |
| RF-26 | Lista y detalle de productos | `/admin/productos` | ADMIN, VENDEDOR | Alta |
| RF-27 | Crear, editar, inactivar y borrar productos. El stock no se edita aquí | `/admin/productos` | ADMIN | Alta |
| RF-28 | Lista de órdenes con filtro por estado | `/admin/pedidos` | ADMIN, VENDEDOR | Alta |
| RF-29 | Anular una orden | `/admin/pedidos` | ADMIN | Alta |
| RF-30 | Movimientos de stock y reposición | `/admin/movimientos` | ADMIN | Alta |
| RF-31 | CRUD de jugadores | `/admin/jugadores` | ADMIN | Alta |
| RF-32 | CRUD de mercaderes, cuidando que quede al menos un ADMINISTRADOR activo | `/admin/mercaderes` | ADMIN | Alta |
| RF-33 | Consulta de la auditoría de cambios de productos | `/admin/auditoria` | ADMIN | Media |

#### Control de acceso en el frontend

| ID | Requisito | Prioridad |
|---|---|---|
| RF-34 | `/perfil` exige sesión iniciada | Alta |
| RF-35 | `/carrito`, `/checkout`, `/compra-*` y `/mis-pedidos` exigen rol CLIENTE | Alta |
| RF-36 | Todo `/admin/*` exige un mercader; movimientos, auditoría, jugadores y mercaderes exigen ADMINISTRADOR | Alta |
| RF-37 | **El menú del panel muestra a cada rol solo lo que puede usar** (Anexo 1: "los demás accesos no deben aparecer en la vista del vendedor") | Alta |
| RF-38 | Quien entra sin permiso ve un aviso que explica el motivo y le ofrece su salida | Media |

#### Backend y API REST (nuevos en esta versión)

| ID | Requisito | Prioridad |
|---|---|---|
| RF-39 | **El backend persiste todos los datos en MySQL** mediante entidades JPA y repositorios Spring Data | Alta |
| RF-40 | **La API expone operaciones CRUD** de productos, jugadores y mercaderes (GET, POST, PUT, DELETE) | Alta |
| RF-41 | **Todas las rutas llevan versión**: `/api/v1/...` | Alta |
| RF-42 | **Swagger documenta todos los endpoints** y permite probarlos con el token (botón *Authorize*) | Alta |
| RF-43 | **`POST /auth/login` valida correo y clave y devuelve un JWT** firmado (HS256) con el id y el rol del usuario | Alta |
| RF-44 | **`POST /auth/renovar` entrega un token nuevo** a quien tiene uno vigente | Alta |
| RF-45 | **Cada endpoint protegido exige el rol que corresponde**: 401 si no hay token válido, 403 si el rol no alcanza | Alta |
| RF-46 | **Una cuenta inactivada pierde el acceso en la siguiente petición**, aunque su token siga vigente | Alta |
| RF-47 | **El carrito se identifica por el token**: ninguna ruta del carrito ni de "mis pedidos" recibe el id del jugador | Alta |
| RF-48 | **Todos los errores salen con la misma forma JSON** (`estado`, `mensaje`, `ruta`, `fecha`) y su código HTTP | Media |
| RF-49 | **Los datos de entrada se validan en el backend** (`@Valid`), además de en el frontend | Alta |

> Los requisitos en **negrita** son nuevos en esta versión.

### 3.3 Requisitos no funcionales

| ID | Requisito | Cómo se verifica |
|---|---|---|
| RNF-01 | Diseño responsivo en móvil, tableta y escritorio | `frontend/scripts/responsive.mjs` |
| RNF-02 | Componentes de responsabilidad única | Revisión de código y `npm run lint` |
| RNF-03 | **Seguridad de las credenciales**: claves con hash BCrypt; el token firmado; un token adulterado, vencido o de otra clave se rechaza | `AuthYJwtTest` (9 pruebas) |
| RNF-04 | **Seguridad del acceso**: la autorización se decide en el servidor; el frontend solo adapta la vista | `SeguridadIntegrationTest` (12 pruebas HTTP) |
| RNF-05 | **Integridad transaccional**: cada operación de venta es una transacción; si una regla falla, no queda nada a medias | `@Transactional` en los servicios; `VentaServiceTest` |
| RNF-06 | **Cobertura de pruebas** ≥ 90 % de líneas en el frontend | `npm run coverage`: 92 % de líneas, 210 pruebas |
| RNF-07 | **Pruebas del backend**: cada regla de negocio tiene al menos una prueba | `./mvnw test`: 59 pruebas |
| RNF-08 | **Despliegue reproducible**: todo el sistema se levanta con un comando | `docker compose up --build` |
| RNF-09 | **Eficiencia del flujo de datos**: cada respuesta trae los datos derivados que la pantalla necesita (nombre de categoría, totales de la venta, cantidad de ventas), para no pedir dato por dato; las peticiones independientes salen en paralelo | DTOs del backend; `Promise.all` en el frontend |
| RNF-10 | **Sesión persistente y segura**: el token se renueva al abrir la página; un 401 cierra la sesión en pantalla; sin red, la sesión no se pierde | `useAuth.spec.js`, `http.spec.js` |
| RNF-11 | **Accesibilidad**: contraste, navegación por teclado, etiquetas en los formularios | Consultas por rol en las pruebas |
| RNF-12 | **Trazabilidad con el SQL**: cada mensaje de error de negocio repite el del script Oracle | Pruebas del backend |

### 3.4 Reglas de negocio

Vienen del script `tienda_tierra_media.sql`. En Oracle vivían en paquetes PL/SQL y en un trigger; ahora viven en los `@Service` de Spring Boot.

| ID | Regla | En Oracle | En Spring Boot |
|---|---|---|---|
| RN-01 | Solo participan jugadores y mercaderes **ACTIVOS** | `PKG_VENTAS` (-20005, -20006) | `AuthService`, `VentaService`, `JwtAuthenticationFilter` |
| RN-02 | El producto debe estar **ACTIVO** y con stock suficiente | `PKG_INVENTARIO` (-20003, -20004) | `InventarioService.descontar` |
| RN-03 | El jugador solo compra productos de **su nivel o menor** | `PKG_VENTAS` (-20007) | `VentaService.agregarAlCarrito` |
| RN-04 | La venta nace **ABIERTA**; luego se CONFIRMA o se ANULA | `PKG_VENTAS` (-20008) | `VentaService` |
| RN-05 | No se confirma una venta **sin productos** | `PKG_VENTAS` (-20009) | `VentaService.confirmarCarrito` |
| RN-06 | Al vender, el stock baja y queda una **SALIDA** | `PKG_INVENTARIO.DESCONTAR_STOCK` | `InventarioService.descontar` |
| RN-07 | Al anular, el stock vuelve y queda una **ENTRADA** | `PKG_INVENTARIO.DEVOLVER_STOCK` | `InventarioService.devolver` |
| RN-08 | El precio se **copia al detalle** al vender | `PKG_VENTAS.AGREGAR_PRODUCTO` | `VentaService.agregarAlCarrito` |
| RN-09 | No se elimina lo que tiene historial: se deja **INACTIVO** | `SP_ELIMINAR_*` | `ProductoService`, `JugadorService`, `MercaderService` |
| RN-10 | Todo cambio de **precio o estado** de un producto queda **auditado** | `TR_AUDITAR_PRODUCTO` | `AuditoriaService` |
| RN-11 | Nunca queda el sistema sin un **ADMINISTRADOR activo** | — (propia del equipo) | `MercaderService` |

### 3.5 Modelo de datos

El Anexo 1 propone cinco tablas: USUARIO, BOLETA, DETALLE_BOLETA, PRODUCTO y CATEGORIA. El modelo de la tienda **contiene esa propuesta** y la extiende con las tablas que exigen las reglas de negocio:

| Propuesta del Anexo | Tabla en MySQL | Nota |
|---|---|---|
| USUARIO | **USUARIO** | Une las tablas JUGADOR y MERCADER de la Etapa 1, con un campo `rol` |
| BOLETA | **VENTA** | La venta ABIERTA es el carrito; CONFIRMADA es la boleta |
| DETALLE_BOLETA | **DETALLE_VENTA** | Guarda el precio del día (RN-08) |
| PRODUCTO | **PRODUCTO** | |
| CATEGORIA | **CATEGORIA** | |
| — | **RAZA** | Catálogo de razas del jugador |
| — | **MOVIMIENTO_STOCK** | Historial de entradas y salidas (RN-06, RN-07) |
| — | **AUDITORIA_PRODUCTO** | Rastro de cambios (RN-10) |

```
 RAZA 1───* USUARIO 1───* VENTA *───1 USUARIO (mercader)
                            │1
                            *
 CATEGORIA 1───* PRODUCTO 1───* DETALLE_VENTA
                     │1
                     ├───* MOVIMIENTO_STOCK *───0..1 VENTA
                     └───* AUDITORIA_PRODUCTO
```

| Tabla | Columnas principales |
|---|---|
| USUARIO | usuario_id, nombre, email (único), password (BCrypt), rol, estado, nivel, raza_id |
| PRODUCTO | producto_id, categoria_id, nombre, precio, stock, nivel_requerido, estado, imagen |
| VENTA | venta_id (desde 1001), jugador_id, mercader_id, fecha_venta, estado |
| DETALLE_VENTA | detalle_id, venta_id, producto_id, cantidad, precio_unitario |
| MOVIMIENTO_STOCK | movimiento_id, producto_id, fecha, tipo (ENTRADA/SALIDA), cantidad, venta_id, observacion |
| AUDITORIA_PRODUCTO | auditoria_id, producto_id, fecha, usuario_bd, campo, valor_anterior, valor_nuevo |

Los `CHECK` del script Oracle se mantienen (precio > 0, stock ≥ 0, estados válidos), y Hibernate arranca en modo `validate`: si una entidad no calza con el script, el backend no arranca.

**Atributos derivados (no son columnas):** la **rareza** se deriva del nivel requerido y la **oferta** del stock (`frontend/src/utils/`).

---

## 4. Arquitectura

### 4.1 Capas del backend

| Paquete | Responsabilidad |
|---|---|
| `controller` | Recibe la petición HTTP, valida el DTO (`@Valid`), revisa el rol (`@PreAuthorize`) y delega |
| `service` | Las reglas de negocio, en transacciones (`@Transactional`) |
| `repository` | Acceso a datos con Spring Data JPA: las consultas salen del nombre del método |
| `entity` | Una clase por tabla |
| `dto` | La forma del JSON. La entidad nunca sale tal cual: así la contraseña nunca viaja |
| `security` | `JwtService` (firma y verifica), `JwtAuthenticationFilter` (lee el token de cada petición), `SecurityConfig` (rutas públicas, 401/403) |
| `exception` | `GlobalExceptionHandler` traduce cada excepción a su código HTTP |

### 4.2 Autenticación y autorización

1. El usuario envía correo y clave a `POST /api/v1/auth/login`.
2. `AuthService` busca el correo, compara la clave con el hash BCrypt y revisa que la cuenta esté ACTIVA.
3. `JwtService` firma un token con `sub` (id), `rol`, `iat` y `exp` (2 horas).
4. El frontend guarda `{ token, usuario }` en `localStorage` y lo manda en cada petición.
5. En cada petición, `JwtAuthenticationFilter` verifica la firma y el vencimiento, **vuelve a leer al usuario de la base** y, si sigue ACTIVO, lo deja autenticado con su rol.
6. `@PreAuthorize("hasRole('ADMINISTRADOR')")` en cada método decide si el rol alcanza.
7. Al abrir la página, el frontend pide `POST /auth/renovar`: obtiene un token nuevo y los datos frescos del usuario.

### 4.3 El flujo de compra

```
 /productos/:id ── POST /carrito/productos ──▶ valida nivel y stock, descuenta, registra SALIDA
 /carrito        ── GET  /carrito           ──▶ la venta ABIERTA con líneas y total
 /checkout       ── POST /carrito/confirmar ──▶ ABIERTA → CONFIRMADA
 /compra-exitosa ── GET  /ventas/{id}       ──▶ la boleta (404 si es de otro jugador)
 /mis-pedidos    ── GET  /ventas/mias       ──▶ sus compras
 panel           ── POST /ventas/{id}/anular ─▶ devuelve el stock, registra ENTRADA
```

---

## 5. Matriz de trazabilidad (Evaluación 3)

| Indicador del Anexo | Requisitos | Evidencia |
|---|---|---|
| Backend conectado a una base, con lógica de negocio y modelo de datos | RF-39, RN-01 a RN-11, 3.5 | `backend/`, `database/`, `VentaServiceTest`, `ProductoServiceTest`, `UsuariosServiceTest` |
| API REST con CRUD, versionada y en Swagger | RF-40, RF-41, RF-42 | Controladores, `/swagger-ui.html`, `Documentacion APIs.xlsx` |
| Integración frontend–backend | RF-14 a RF-33, RNF-09 | `frontend/src/services/`, `Documentacion APIs e Integracion.docx` |
| Autenticación con roles y JWT | RF-43 a RF-47, RNF-03, RNF-04 | `security/`, `AuthYJwtTest`, `SeguridadIntegrationTest` |
| Gestión de sesión en el frontend | RF-14, RNF-10 | `AuthProvider.jsx`, `http.js`, `useAuth.spec.js`, `http.spec.js` |
| Restricciones de acceso en el frontend | RF-34 a RF-38 | `RutaProtegida.jsx`, `AdminLayout.jsx`, `AdminLayout.spec.js`, `RutaProtegida.spec.js` |

---

## 6. Qué cambió respecto a la versión 2

| Antes (v2) | Ahora (v3) |
|---|---|
| Sin servidor: las 9 tablas en `localStorage` | Backend Spring Boot + MySQL en Docker |
| Tablas JUGADOR y MERCADER separadas | Una tabla USUARIO con `rol` (los 3 roles del Anexo) |
| Cargos ADMINISTRADOR, VENDEDOR y HERRERO | ADMINISTRADOR y VENDEDOR; el HERRERO pasó a VENDEDOR |
| El VENDEDOR veía el panel completo en modo consulta | El VENDEDOR solo ve productos y pedidos |
| Contraseñas en texto plano en el navegador | Hash BCrypt en la base; la clave solo viaja en el login |
| La sesión guardaba `{ tipo, id }` | La sesión guarda el JWT y se renueva al abrir la página |
| Las reglas se validaban en el navegador | Las reglas se validan en el servidor, en transacciones |
| 452 pruebas Jasmine sobre `localStorage` | 210 pruebas Jasmine con un backend simulado + 59 pruebas JUnit en el backend |
