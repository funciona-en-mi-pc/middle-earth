# Cobertura del testing — Etapa 3

**Middle-earth: The Lost Age** · DSY1104 · Evaluación Parcial 3

El sistema se prueba en tres niveles:

| Nivel | Herramienta | Dónde | Cantidad |
|---|---|---|---|
| Unitario y de integración, backend | JUnit 5, Mockito, MockMvc, H2 | `backend/src/test/` | **59** |
| Componentes y páginas, frontend | Jasmine + Karma (Chrome), Testing Library | `frontend/src/**/*.spec.js` | **210** |
| De punta a punta | Chrome controlado por script, con los 3 contenedores | Recorrido documentado en el documento de integración | **31 pasos** |

```bash
cd backend  && ./mvnw test
cd frontend && npm test
cd frontend && npm run coverage     # informe en frontend/coverage/index.html
```

---

## 1. Backend

### 1.1 Qué se prueba y cómo

| Clase | Tipo | Pruebas | Qué cubre |
|---|---|---|---|
| `VentaServiceTest` | Unitaria | 16 | Reglas 1 a 8: nivel (Frodo y el Bastón), stock (999 Cotas de Mithril), producto inactivo, jugador inactivo, sin mercader activo, SALIDA y precio del día, carrito reutilizado, confirmar, venta vacía, anular con ENTRADA, no anular dos veces, vaciar, boleta ajena |
| `UsuariosServiceTest` | Unitaria | 12 | Registro con BCrypt, correo repetido, raza inexistente, contraseña vacía no cambia, regla 9 en jugadores y mercaderes, último administrador (inactivar y degradar) |
| `ProductoServiceTest` | Unitaria | 10 | Filtros del catálogo, creación con stock 0, categoría inexistente, auditoría (regla 10), editar no toca el stock, regla 9, reposición |
| `AuthYJwtTest` | Unitaria | 9 | Login correcto, mercader, mismo mensaje para correo y clave, cuenta inactiva, renovar, token adulterado, de otra clave y vencido |
| `SeguridadIntegrationTest` | Integración | 12 | La aplicación completa con H2 y peticiones HTTP reales: lo público, 401 sin token o con token inventado, permisos de CLIENTE, VENDEDOR y ADMINISTRADOR, la compra de punta a punta y la cuenta inactivada con token vigente |

**Pruebas unitarias:** los repositorios son simulados con Mockito (`@Mock`), así se prueba solo la lógica. Los servicios colaboradores (InventarioService, AuditoriaService) se usan reales, porque sus reglas son parte de lo que se prueba.

**Pruebas de integración:** `@SpringBootTest` levanta toda la aplicación contra **H2**, una base en memoria que nace vacía en cada corrida. `MockMvc` hace las peticiones HTTP, y cada prueba corre en una transacción que se deshace al terminar.

### 1.2 Resultado

```
Tests run: 59, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

---

## 2. Frontend

### 2.1 Cómo se prueba sin el backend

Las páginas piden los datos con `fetch`. En las pruebas, `src/pruebas/apiFalsa.js` reemplaza `fetch` por un espía de Jasmine que responde como la API:

```js
const api = simularApi({
  'GET /productos/6': porId(6),
  'POST /carrito/productos': error(409, 'Stock insuficiente. Disponible: 3'),
})
// ... después de pulsar el botón:
expect(await screen.findByText('Stock insuficiente. Disponible: 3')).toBeTruthy()
expect(api.llamadas('POST /carrito/productos')).toEqual([{ productoId: 6, cantidad: 1 }])
```

Así cada prueba comprueba dos cosas: **qué le pidió la página al servidor** y **cómo mostró la respuesta**, incluidos los errores 401, 403, 404 y 409.

**Un detalle de Jasmine:** `waitFor(() => expect(...))` no funciona igual que en Jest, porque el `expect` de Jasmine no lanza un error al fallar, solo lo anota. Por eso las esperas usan `esperarQue(() => condición)` (`src/pruebas/dibujar.js`), que sí lanza mientras la condición no se cumple.

### 2.2 Las cuatro categorías del Anexo de la Evaluación 2

| Categoría | Ejemplos |
|---|---|
| Renderizado | El catálogo dibuja una ficha por objeto; el aviso de "Cargando..." y el de error aparecen solo cuando corresponde |
| Props | `ProductoCard` muestra lo que recibe; `RutaProtegida` decide según `tipo` y `cargo` |
| Estado | El formulario de login marca el error al salir del campo; el filtro del catálogo cambia la lista |
| Eventos | Agregar al carrito manda la cantidad elegida; el borrado pregunta antes de llamar al backend |

### 2.3 Lo que pide la Evaluación 3 del frontend

| Indicador | Pruebas |
|---|---|
| Sesión persistente y segura (IE3.3.2) | `useAuth.spec.js`: arranca dentro con la sesión guardada y renueva el token; un 401 la cierra; sin red no se pierde. `http.spec.js`: el token viaja en `Authorization`; un 401 borra la sesión |
| Restricciones de acceso (IE3.3.3) | `AdminLayout.spec.js`: el VENDEDOR solo ve Tablero, Productos y Pedidos. `RutaProtegida.spec.js`: el VENDEDOR es bloqueado en las secciones del ADMINISTRADOR. `AdminProductos.spec.js` y `AdminPedidos.spec.js`: sin botones de edición ni de anulación |

### 2.4 Cobertura

| Métrica | Resultado |
|---|---|
| Sentencias | 90,83 % (813/895) |
| Ramas | 84,99 % (572/673) |
| Funciones | 87,86 % (268/305) |
| **Líneas** | **91,97 % (722/785)** |

| Carpeta | Líneas | Ramas |
|---|---|---|
| `components/` | 100 % | 95,9 % |
| `utils/` | 97,0 % | 82,0 % |
| `layouts/` | 95,7 % | 100 % |
| `pages/` | 95,2 % | 91,7 % |
| `context/` | 92,0 % | 100 % |
| `services/` | 90,1 % | 75,8 % |
| `pages/admin/` | 86,4 % | 81,2 % |

Lo que queda sin cubrir es sobre todo el camino de error de formularios del panel que ya se prueba en otras páginas con el mismo patrón, y ramas defensivas de los services (por ejemplo, un campo numérico que llega vacío).

---

## 3. De punta a punta

Con `docker compose up`, un script maneja Chrome como un usuario y recorre la tienda pasando por la interfaz, Nginx, Spring Boot y MySQL: registro, login, la regla de nivel, el carrito, los dos caminos de pago, el VENDEDOR con su menú reducido y el ADMINISTRADOR editando, reponiendo, anulando y chocando con las reglas 9 y del último administrador. Resultado: **31 de 31 pasos correctos**. El detalle está en *Documentacion APIs e Integracion.docx*.
