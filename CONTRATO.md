# CONTRATO del proyecto

Acuerdo entre Javier y José. **Todo lo que está aquí es obligatorio**: si los dos respetamos estos nombres, el código de uno encaja con el del otro sin tocarlo.

**Si algo de aquí hay que cambiar, se avisa al otro antes.** No se cambia por cuenta propia.

> **Etapa 3.** El repositorio ahora tiene tres carpetas: `frontend/`, `backend/` y `database/`. Los datos viven en MySQL y llegan por la API REST. Este contrato describe esa versión.

---

## 1. De dónde sale cada cosa

| | Fuente |
|---|---|
| **Estructura de la base** | `database/01_tablas.sql` (de ahí salen las entidades JPA) |
| **Datos de arranque** | `database/02_datos.sql` |
| **Reglas de negocio** | Los `@Service` de `backend/`, que replican el script Oracle de la etapa 1 |
| **Roles** | Anexo 1 de la evaluación 3: ADMINISTRADOR, VENDEDOR, CLIENTE |
| **Solo el estilo visual** | El mockup de la etapa 1 |

---

## 2. Modelo de datos (JSON de la API)

Los nombres van en **camelCase**, los mismos que usaba el frontend en la etapa 2.

| Recurso | Campos que devuelve la API |
|---|---|
| producto | `productoId`, `categoriaId`, `categoriaNombre`, `nombre`, `precio`, `stock`, `nivelRequerido`, `estado`, `imagen` |
| venta | `ventaId`, `jugadorId`, `jugadorNombre`, `mercaderId`, `mercaderNombre`, `fechaVenta`, `estado`, `total`, `cantidadProductos`, `detalles[]` |
| detalle | `detalleId`, `productoId`, `productoNombre`, `cantidad`, `precioUnitario`, `subtotal` |
| jugador | `jugadorId`, `razaId`, `razaNombre`, `nombre`, `nivel`, `email`, `estado`, `cantidadVentas` |
| mercader | `mercaderId`, `nombre`, `cargo`, `email`, `estado`, `cantidadVentas` |
| movimiento | `movimientoId`, `productoId`, `productoNombre`, `fechaMovimiento`, `tipoMovimiento`, `cantidad`, `ventaId`, `observacion` |
| auditoría | `auditoriaId`, `productoId`, `productoNombre`, `fechaCambio`, `usuarioBd`, `campoModificado`, `valorAnterior`, `valorNuevo` |
| error | `estado`, `mensaje`, `ruta`, `fecha` |

**Valores fijos:**

| Campo | Valores posibles |
|---|---|
| `estado` de usuario y producto | `'ACTIVO'` · `'INACTIVO'` |
| `estado` de venta | `'ABIERTA'` · `'CONFIRMADA'` · `'ANULADA'` |
| `tipoMovimiento` | `'ENTRADA'` · `'SALIDA'` |
| `rol` en la base | `'ADMINISTRADOR'` · `'VENDEDOR'` · `'CLIENTE'` |
| `cargo` del mercader | `'ADMINISTRADOR'` · `'VENDEDOR'` (el HERRERO de la etapa 2 ya no existe) |

Las fechas llegan en ISO 8601 UTC. **La API nunca devuelve contraseñas.**

---

## 3. Cómo responden los services del frontend

Todos son **asíncronos**: devuelven una promesa. Las páginas los usan con `await`, o dentro del hook `useCarga`.

**Las que pueden fallar** devuelven la misma forma que en la etapa 2:

```js
{ ok: true,  ...datos }              // salió bien
{ ok: false, error: 'mensaje' }      // falló; el mensaje lo escribe el backend
```

**Las que solo consultan** devuelven el dato directo, y si falla **lanzan** el error, que `useCarga` muestra con `<Cargando error={...} />`.

**Nadie llama a `fetch` directamente:** todo pasa por `services/http.js`.

### `services/http.js` — Javier
```js
pedir(ruta, { metodo, cuerpo })   // { ok, datos } | { ok: false, estado, error }. Nunca lanza
consultar(ruta)                   // el dato, o lanza
consultarUno(ruta)                // el dato, o null si es 404
conFiltros(ruta, filtros)         // arma ?a=1&b=2 saltándose lo vacío
EVENTO_SESION_VENCIDA             // se lanza cuando el servidor responde 401
```

### `services/authService.js` — Javier
```js
iniciarSesion(email, password)    // { ok, usuario } | { ok: false, error }. Guarda { token, usuario }
renovarSesion()                   // token nuevo y usuario fresco
cerrarSesion()
sesionGuardada()                  // { token, usuario } | null
```
El **usuario con sesión** sigue teniendo esta forma, la que José recibe desde `useAuth()`:
```js
{ id, nombre, email, tipo: 'JUGADOR' | 'MERCADER', cargo, nivel, razaId, razaNombre }
```

### `services/jugadorService.js` y `mercaderService.js` — Javier
```js
listarRazas()  listarJugadores()  crearJugador(datos)  actualizarJugador(id, cambios)  eliminarJugador(id)  inactivarJugador(id)
listarMercaderes()  crearMercader(datos)  actualizarMercader(id, cambios)  eliminarMercader(id)  inactivarMercader(id)
CARGOS = ['ADMINISTRADOR', 'VENDEDOR']
```

### `services/auditoriaService.js` — Javier
```js
listarAuditoria({ productoId, campo })
CAMPOS_AUDITADOS = ['precio', 'estado']
```
El registro lo hace el **backend** al editar un producto; el frontend solo consulta.

### `services/productoService.js` — José
```js
listarCategorias()  listarProductos({ categoriaId, soloActivos, nivelMaximo })  obtenerProducto(id)  productosDestacados(n)
crearProducto(datos)  actualizarProducto(id, cambios)  eliminarProducto(id)  inactivarProducto(id)
rutaImagen(producto)  estaAgotado(producto)  STOCK_CRITICO = 5
```

### `services/inventarioService.js` — José
```js
listarMovimientos({ productoId, tipo })
reponerStock(productoId, cantidad)
```
Descontar y devolver stock ya no se hace desde el frontend: el backend lo hace dentro de la transacción de la venta.

### `services/ventaService.js` — José
```js
miCarrito()                         // la venta ABIERTA o null
cantidadItemsCarrito()              // lo usa la Navbar
agregarAlCarrito(productoId, cantidad)
confirmarCarrito()
vaciarCarrito()
misPedidos()                        // lo usan Mis pedidos y Perfil (Javier)
obtenerVenta(ventaId)               // null si no existe o es de otro jugador
listarVentas({ estado })            // panel
anularVenta(ventaId)                // panel, solo ADMINISTRADOR
EVENTO_CARRITO                      // se lanza al agregar, vaciar o pagar
```
**Ninguna función del carrito recibe el id del jugador:** el backend lo saca del token.

---

## 4. Rutas y permisos

| Ruta | Página | Quién entra | Dueño |
|---|---|---|---|
| `/`, `/catalogo`, `/categorias`, `/ofertas`, `/productos/:id` | Tienda | Todos | ⚔️ José |
| `/login`, `/registro` | Cuenta | Todos | 🧙 Javier |
| `/perfil` | Perfil | Con sesión | 🧙 Javier |
| `/carrito`, `/checkout`, `/compra-exitosa/:id`, `/compra-fallida` | Compra | CLIENTE | ⚔️ José / 🧙 Javier |
| `/mis-pedidos` | Mis pedidos | CLIENTE | 🧙 Javier |
| `/admin`, `/admin/productos`, `/admin/pedidos` | Panel | ADMINISTRADOR, VENDEDOR | ⚔️ José |
| `/admin/movimientos` | Panel | ADMINISTRADOR | ⚔️ José |
| `/admin/auditoria`, `/admin/jugadores`, `/admin/mercaderes` | Panel | ADMINISTRADOR | 🧙 Javier |

El VENDEDOR **no ve** en el menú lo que no puede usar (Anexo 1). Las rutas se protegen con `RutaProtegida`, y la API con `@PreAuthorize`.

---

## 5. El backend: quién es dueño de qué

| Paquete / archivo | Dueño |
|---|---|
| `security/` (JWT, filtro, SecurityConfig), `AuthService`, `AuthController` | 🧙 Javier |
| `JugadorService`, `MercaderService`, `AuditoriaService` y sus controladores | 🧙 Javier |
| `ProductoService`, `InventarioService`, `VentaService` y sus controladores | ⚔️ José |
| `entity/`, `repository/`, `dto/`, `exception/`, `application.yml` | Compartidos |
| `database/*.sql`, `docker-compose.yml` | Compartidos |

**Archivos compartidos:** se tocan avisando al otro. En el frontend siguen siendo `App.jsx`, `main.jsx`, `Navbar.jsx`, `Footer.jsx`, los layouts, `context/` y `styles.css`.

---

## 6. Componentes y hooks compartidos

| Pieza | Dueño | Cómo se usa |
|---|---|---|
| `useCarga` | Javier | `const { datos, cargando, error, recargar } = useCarga(() => listarProductos(), [filtro])` |
| `Cargando` | Javier | `{!datos && <Cargando error={error} />}` |
| `CintaRegion` | Javier | `<CintaRegion region="erebor" nombre="Erebor" subtitulo="..." />` |
| `ProductoCard` | José | `<ProductoCard producto={producto} nivelJugador={nivel} />` |
| `RutaProtegida` | Javier | `<RutaProtegida tipo="MERCADER" cargo="ADMINISTRADOR" />` |

**Regiones disponibles:** `rivendel`, `erebor`, `comarca`, `minas-tirith`, `lothlorien`, `rohan`, `moria`, `bree`, `orthanc`.

---

## 7. Clases de CSS que ya existen

| Para | Clases |
|---|---|
| Cabecera de página | `page-head`, `eyebrow`, `lede`, `section` |
| Ficha de producto | `item-card`, `item-thumb`, `item-categoria`, `item-name`, `item-meta`, `item-price`, `coin` |
| Filtros | `filtros`, `filtros-grupo`, `filtros-titulo`, `filter-btn` (con `active`) |
| Formularios | `form-wrap`, `form-card`, `form-logo`, `sigil-big`, `field` |
| Tablas | `table-card`, y `<Table>` de react-bootstrap |
| Indicadores | `kpi` con `.n` (la cifra) y `.l` (el rótulo) |
| Etiquetas | `badge` más `ok`, `alerta` o `aviso` |
| Botones | `btn btn-oro` (principal), `btn btn-linea` (secundario), `btn-sm` |
| Sin resultados | `empty-state` |

---

## 8. Reglas de negocio y dónde se cumplen

| # | Regla | Dónde (backend) |
|---|---|---|
| 1 | Solo participan usuarios ACTIVOS | `AuthService`, `VentaService`, `JwtAuthenticationFilter` |
| 2 | Producto ACTIVO y con stock suficiente | `InventarioService.descontar` |
| 3 | El jugador solo compra lo de su nivel o menor | `VentaService.agregarAlCarrito` |
| 4 | La venta nace ABIERTA; luego se CONFIRMA o se ANULA | `VentaService` |
| 5 | No se confirma una venta sin productos | `VentaService.confirmarCarrito` |
| 6 | Al vender, el stock baja y queda una SALIDA | `InventarioService.descontar` |
| 7 | Al anular, el stock vuelve y queda una ENTRADA | `InventarioService.devolver` |
| 8 | El precio se copia al detalle | `VentaService.agregarAlCarrito` |
| 9 | Lo que tiene historial no se borra: se deja INACTIVO | `ProductoService`, `JugadorService`, `MercaderService` |
| 10 | Todo cambio de precio o estado queda auditado | `AuditoriaService` (lo llama `ProductoService.actualizar`) |

El stock **solo** cambia en `InventarioService`, y un producto nuevo nace con stock 0.

---

## 9. Usuarios de prueba

| Nombre | Correo | Contraseña | Rol |
|---|---|---|---|
| Aragorn | `aragorn@gondor.me` | `aragorn123` | CLIENTE, nivel 25 |
| Frodo Bolson | `frodo@comarca.me` | `frodo123` | CLIENTE, nivel 5 |
| Legolas | `legolas@bosqueverde.me` | `legolas123` | CLIENTE, nivel 20 |
| Gimli | `gimli@erebor.me` | `gimli123` | CLIENTE, nivel 18 |
| Gandalf | `gandalf@istari.me` | `gandalf123` | CLIENTE, nivel 50 |
| Boromir | `boromir@gondor.me` | `boromir123` | CLIENTE, **INACTIVO** |
| Elrond | `elrond@rivendel.me` | `elrond123` | ADMINISTRADOR |
| Cebadilla Mantecona | `cebadilla@pony.me` | `cebadilla1` | VENDEDOR |
| Grimbold Martillo | `grimbold@erebor.me` | `grimbold1` | VENDEDOR |
| Grima | `grima@isengard.me` | `grima123` | VENDEDOR, **INACTIVO** |

---

## 10. Convenciones de trabajo

**Ramas:** cada uno hace commit solo en la suya, `dev-javier` o `dev-jose`. A `main` se llega por pull request en las reuniones de hito.

**Mensajes de commit:** `feat:`, `fix:`, `chore:`, `test:`, `docs:`, `style:`, `refactor:`.

**Antes de hacer commit:**

| Dónde | Comando |
|---|---|
| `frontend/` | `npm run lint` y `npm test` sin errores |
| `backend/` | `./mvnw test` sin errores |

**No instalar librerías nuevas sin avisar.**
