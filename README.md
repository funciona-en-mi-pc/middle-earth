# Middle-earth: The Lost Age

Tienda de equipamiento para un videojuego RPG de El Señor de los Anillos. Un **jugador** compra armas, armaduras, pociones y accesorios; un **mercader** atiende la tienda desde el panel de administración.

Proyecto Fullstack de Duoc UC (DSY1104) — **Javier Vega** y **José Fierro**.

![La tienda](docs/capturas/01-inicio.jpg)

---

## Arquitectura

Tres contenedores Docker, uno por capa:

```
  Navegador
      │  http://localhost:8081
      ▼
┌──────────────┐  /api/v1/...  ┌──────────────┐   JDBC    ┌──────────────┐
│   frontend   │ ────────────▶ │   backend    │ ────────▶ │   database   │
│ React + Vite │               │ Spring Boot  │           │   MySQL 8    │
│ servido por  │ ◀──────────── │ API REST     │ ◀──────── │ 8 tablas     │
│    Nginx     │     JSON      │ JWT, Swagger │           │              │
└──────────────┘               └──────────────┘           └──────────────┘
   puerto 8081                    puerto 8080                puerto 3307
```

- **frontend/**: React 19, React Router, React Bootstrap. Las páginas piden los datos a `src/services/`, y esos services hablan con la API usando `fetch` (`src/services/http.js`).
- **backend/**: Spring Boot 3.5 con Java 21. Spring Data JPA, Spring Security con JWT, validación y Swagger (springdoc).
- **database/**: los scripts MySQL. `01_tablas.sql` crea la estructura y `02_datos.sql` carga los datos de la Tierra Media.

Nginx entrega la aplicación React y reenvía `/api/` al backend. Así el navegador habla con un solo servidor y no hace falta configurar CORS.

## Cómo levantarlo

Requisito: **Docker** con Docker Compose. No hace falta tener instalados Java, Maven, Node ni MySQL, porque todo corre dentro de los contenedores.

```bash
docker compose up --build      # la primera vez tarda unos minutos: descarga y compila
```

| Qué | Dónde |
|---|---|
| La tienda | http://localhost:8081 |
| Swagger (documentación de la API) | http://localhost:8080/swagger-ui.html |
| La API | http://localhost:8080/api/v1 |
| MySQL (desde tu equipo) | `localhost:3307`, base `tierra_media`, usuario `tienda` / `tienda123` |

```bash
docker compose down            # apaga todo; los datos se conservan
docker compose down -v         # apaga y BORRA la base: al volver a subir, se siembra de nuevo
```

### Modo desarrollo, sin Docker para el código

Sirve para programar con recarga automática. La base sigue en Docker:

```bash
docker compose up -d database

cd backend
DB_PORT=3307 ./mvnw spring-boot:run      # API en http://localhost:8080

cd frontend
npm install
npm run dev                              # http://localhost:5173 (Vite reenvía /api al 8080)
```

## Usuarios de prueba

| Rol | Correo | Contraseña | Para qué sirve |
|---|---|---|---|
| CLIENTE | `aragorn@gondor.me` | `aragorn123` | Nivel 25: compra casi todo |
| CLIENTE | `frodo@comarca.me` | `frodo123` | Nivel 5: no le alcanza para el Bastón de Mago (regla 3) |
| CLIENTE | `gandalf@istari.me` | `gandalf123` | Nivel 50: compra todo |
| CLIENTE | `boromir@gondor.me` | `boromir123` | INACTIVO: el login lo rechaza (regla 1) |
| ADMINISTRADOR | `elrond@rivendel.me` | `elrond123` | Acceso total al panel |
| VENDEDOR | `cebadilla@pony.me` | `cebadilla1` | Solo ve productos y pedidos |
| VENDEDOR | `grima@isengard.me` | `grima123` | INACTIVO |

En la base no se guardan estas contraseñas: se guarda su hash **BCrypt**.

## Roles y permisos

| | Tienda | Carrito y compras | Panel: productos y pedidos | Panel: editar, anular, movimientos, auditoría, personas |
|---|:---:|:---:|:---:|:---:|
| Visitante | ✔ | — | — | — |
| CLIENTE | ✔ | ✔ | — | — |
| VENDEDOR | ✔ | — | ✔ (solo mirar) | — |
| ADMINISTRADOR | ✔ | — | ✔ | ✔ |

Cada permiso se revisa en tres capas:

1. **El menú esconde** lo que el rol no puede usar.
2. **`RutaProtegida`** bloquea la ruta si se escribe la dirección a mano.
3. **El backend decide**: `@PreAuthorize` en cada endpoint responde **403** aunque alguien se salte el frontend.

## La API

Todas las rutas van bajo `/api/v1`. La versión forma parte de la ruta, así un cambio incompatible se publicaría como `/api/v2` sin romper lo que ya existe.

| Recurso | Endpoints |
|---|---|
| Autenticación | `POST /auth/login`, `POST /auth/renovar` |
| Catálogos | `GET /razas`, `GET /categorias` |
| Productos | `GET /productos`, `GET /productos/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`, `POST /{id}/reposicion` |
| Carrito | `GET /carrito`, `POST /carrito/productos`, `POST /carrito/confirmar`, `DELETE /carrito` |
| Ventas | `GET /ventas/mias`, `GET /ventas`, `GET /ventas/{id}`, `POST /ventas/{id}/anular` |
| Jugadores | `GET`, `POST` (registro público), `PUT /{id}`, `DELETE /{id}` |
| Mercaderes | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Historiales | `GET /movimientos`, `GET /auditoria` |

El detalle de cada endpoint (entrada, respuestas, rol) está en Swagger y en `docs/Documentacion APIs.xlsx`.

**Cómo se usa el token:** `POST /auth/login` devuelve `{ token, usuario }`. Cada petición siguiente lleva la cabecera `Authorization: Bearer <token>`. El token dura 2 horas, y el frontend lo renueva cada vez que se abre la página.

## Las reglas de negocio

Vienen del script Oracle de la etapa 1 y ahora viven en los `@Service` del backend:

| # | Regla | Dónde |
|---|---|---|
| 1 | Solo participan jugadores y mercaderes ACTIVOS | `AuthService`, `VentaService`, `JwtAuthenticationFilter` |
| 2 | No se vende un producto INACTIVO ni sin stock | `InventarioService.descontar` |
| 3 | El jugador solo compra lo que su nivel permite | `VentaService.agregarAlCarrito` |
| 4 | Ciclo de la venta: ABIERTA → CONFIRMADA / ANULADA | `VentaService` |
| 5 | No se confirma una venta sin productos | `VentaService.confirmarCarrito` |
| 6 | Cada descuento de stock deja una SALIDA | `InventarioService` |
| 7 | Anular devuelve el stock y deja una ENTRADA | `VentaService.anularVenta` |
| 8 | La línea de venta guarda el precio del día | `VentaService.agregarAlCarrito` |
| 9 | Con historial no se borra: se deja INACTIVO | `ProductoService`, `JugadorService`, `MercaderService` |
| 10 | Todo cambio de precio o estado queda auditado | `AuditoriaService` |

## Pruebas

```bash
cd backend  && ./mvnw test          # 59 pruebas: JUnit 5 + Mockito + MockMvc (base H2 en memoria)
cd frontend && npm test             # 222 pruebas: Jasmine + Karma en Chrome
cd frontend && npm run coverage     # además genera frontend/coverage/index.html
```

- **Backend:** pruebas unitarias de las 10 reglas (servicios con repositorios simulados) y pruebas de integración de la seguridad. Estas levantan la aplicación completa y le hacen peticiones HTTP reales, para comprobar 401, 403 y la compra de punta a punta.
- **Frontend:** cada página se prueba con un backend falso (`src/pruebas/apiFalsa.js`). Así se comprueba qué pide la página y cómo muestra la respuesta, incluidos los errores.

## Estructura del repositorio

```
middle-earth/
├── backend/             Spring Boot
│   └── src/main/java/com/middleearth/tienda/
│       ├── controller/  los endpoints REST
│       ├── service/     las reglas de negocio
│       ├── repository/  acceso a datos (Spring Data JPA)
│       ├── entity/      una clase por tabla
│       ├── dto/         la forma del JSON que entra y sale
│       ├── security/    JWT, filtro y configuración de Spring Security
│       └── exception/   los errores y su código HTTP
├── frontend/            React (Vite)
│   └── src/
│       ├── services/    hablan con la API (http.js es la única puerta)
│       ├── pages/       una página por ruta; pages/admin/ para el panel
│       ├── components/  piezas reutilizables
│       ├── context/     la sesión (AuthProvider, useAuth)
│       └── pruebas/     el backend falso de las pruebas
├── database/            scripts MySQL (estructura y datos)
├── docs/                ERS, manual, documentación de APIs e integración
└── docker-compose.yml   los tres contenedores
```

## Documentación

| Documento | Archivo |
|---|---|
| Especificación de requisitos | `docs/ERS-v3.md` |
| Documentación de APIs e integración | `docs/Documentacion APIs e Integracion.docx` |
| Planilla de endpoints | `docs/Documentacion APIs.xlsx` |
| Manual de usuario | `docs/Manual de usuario.docx` |

## Etapas

| Etapa | Contenido | Estado |
|---|---|---|
| 1 | Mockup HTML, CSS y JS + base de datos Oracle PL/SQL | Entregada |
| 2 | Frontend en React, pruebas con Jasmine y Karma | Entregada |
| 3 | Backend Spring Boot, MySQL, JWT, Swagger, integración y Docker | Actual |
