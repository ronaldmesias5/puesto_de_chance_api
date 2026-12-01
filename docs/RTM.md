# Matriz de Trazabilidad de Requisitos (RTM)

Proyecto: **Puesto de Chance API**
Fecha de corte: **2026-11-30**
Alcance: historias de usuario del núcleo del negocio (HU-001 a HU-014).

## Cómo leer esta matriz

- **HU**: identificador de la historia de usuario.
- **Criterio de aceptación**: comportamiento verificable que debe cumplirse.
- **Endpoint**: ruta HTTP que expone la funcionalidad.
- **Módulo / Controlador**: archivo que adapta la petición HTTP.
- **Servicio / lógica**: archivo que contiene la regla de negocio (marcado con `@traceability` en JSDoc).
- **Caso de prueba**: prueba automatizada que valida el criterio, en `tests/`.
- **Estado QA**: resultado de la última ejecución (`Aprobado` = prueba en verde).

Las funciones críticas incluyen la etiqueta `@traceability HU-XXX` en su JSDoc, de modo que el código también apunta a esta matriz.

## Matriz

| HU | Historia de usuario | Criterio de aceptación | Endpoint | Módulo / Controlador | Servicio / lógica | Caso de prueba | Estado QA |
|---|---|---|---|---|---|---|---|
| HU-001 | Inicio de sesión | Credenciales válidas retornan token JWT y perfil; credenciales inválidas retornan 401 | `POST /api/v1/auth/login` | `src/controllers/authController.js` → `login` | `src/services/authService.js` → `login` | `tests/auth.test.js` → `test_login_exitoso`, `test_login_credenciales_invalidas` | Aprobado |
| HU-002 | Consulta de perfil autenticado | Con token válido se obtiene el perfil; sin token se rechaza con 401 | `GET /api/v1/auth/perfil` | `src/controllers/authController.js` → `perfil` | `src/services/authService.js` → `perfil`; `src/middlewares/auth.js` → `autenticar` | `tests/auth.test.js` → `test_ruta_protegida_sin_token` | Aprobado |
| HU-003 | Control de acceso por roles | Solo el rol autorizado accede al endpoint; otro rol recibe 403 | — (transversal) | `src/middlewares/auth.js` → `permitir` | `src/middlewares/auth.js` → `permitir` | `tests/tickets.test.js` → `test_admin_no_vende` | Aprobado |
| HU-004 | Creación y consulta de sorteos | El ADMIN crea un sorteo futuro (CHANCE/BALOTO); cualquiera autenticado puede listarlos y consultarlos | `POST /api/v1/sorteos`, `GET /api/v1/sorteos`, `GET /api/v1/sorteos/:id` | `src/controllers/sorteoController.js` → `crear`, `listar`, `obtener` | `src/services/sorteoService.js` → `crear`, `listar`, `obtener` | `tests/caja.test.js` → `test_admin_crea_sorteo` | Aprobado |
| HU-005 | Registro de resultado y liquidación | Al registrar el resultado el sorteo pasa a JUGADO y se calculan los premios de los tiquetes activos | `POST /api/v1/sorteos/:id/resultado` | `src/controllers/sorteoController.js` → `registrarResultado` | `src/services/sorteoService.js` → `registrarResultado`, `liquidarTicket` | `tests/tickets.test.js` → `test_resultado_y_pago_premio` | Aprobado |
| HU-006 | Venta de tiquete de Chance | El VENDEDOR registra 1 a 5 apuestas válidas sobre un sorteo CHANCE abierto; se calcula el total | `POST /api/v1/tickets/chance` | `src/controllers/ticketController.js` → `venderChance` | `src/services/ticketService.js` → `venderChance`; `chanceService.validarApuesta` | `tests/tickets.test.js` → `test_venta_chance`, `test_venta_sorteo_cerrado` | Aprobado |
| HU-007 | Venta de tiquete de Baloto | El VENDEDOR registra 1 a 10 jugadas válidas (manuales o aleatorias) sobre un sorteo BALOTO abierto | `POST /api/v1/tickets/baloto` | `src/controllers/ticketController.js` → `venderBaloto` | `src/services/ticketService.js` → `venderBaloto`; `balotoService.validarJugada` | `tests/tickets.test.js` → `test_venta_baloto` | Aprobado |
| HU-008 | Consulta y listado de tiquetes | Se listan los tiquetes del vendedor (o todos si es ADMIN) y se consulta uno por código con estado de ganador | `GET /api/v1/tickets`, `GET /api/v1/tickets/:codigo` | `src/controllers/ticketController.js` → `listar`, `consultar` | `src/services/ticketService.js` → `listar`, `consultar` | `tests/tickets.test.js` → `test_resultado_y_pago_premio` | Aprobado |
| HU-009 | Anulación de tiquete | Se anula un tiquete ACTIVO con motivo; el VENDEDOR solo los propios y dentro de `MINUTOS_ANULACION`; el ADMIN cualquiera antes del sorteo | `POST /api/v1/tickets/:codigo/anular` | `src/controllers/ticketController.js` → `anular` | `src/services/ticketService.js` → `anular` | `tests/tickets.test.js` → `test_anulacion_ticket`, `test_anulacion_fuera_de_tiempo` | Aprobado |
| HU-010 | Pago de premio | Se paga un tiquete ganador una sola vez; se rechaza si el sorteo no se jugó, no hay premio o está caducado | `POST /api/v1/tickets/:codigo/pagar` | `src/controllers/ticketController.js` → `pagar` | `src/services/ticketService.js` → `pagarPremio` | `tests/tickets.test.js` → `test_resultado_y_pago_premio` | Aprobado |
| HU-011 | Resumen de caja diario | Se suman ventas válidas y premios pagados del día y se calcula el saldo esperado; indica si ya se cerró | `GET /api/v1/caja/resumen` | `src/controllers/cajaController.js` → `resumen` | `src/services/cajaService.js` → `resumen` | `tests/caja.test.js` → `test_resumen_caja_diario` | Aprobado |
| HU-012 | Cierre de caja | Se registra el efectivo reportado y se clasifica la diferencia como CUADRADA, SOBRANTE o FALTANTE; no admite doble cierre | `POST /api/v1/caja/cierre` | `src/controllers/cajaController.js` → `cerrar` | `src/services/cajaService.js` → `cerrar` | `tests/caja.test.js` → `test_cierre_caja_con_faltante` | Aprobado |
| HU-013 | Reglas y premios de Chance | Validación de número, modalidad y valor; pago según cifras acertadas y división por permutaciones en COMBINADO | — (dominio) | Consumido por `ticketController.venderChance` y `sorteoController.registrarResultado` | `src/services/chanceService.js` → `validarApuesta`, `calcularPremio` | `tests/chance.test.js` → `test_premio_directo_4_cifras`, `test_premio_directo_ultimas_cifras`, `test_premio_combinado_divide_por_permutaciones`, `test_validacion_apuesta_invalida` | Aprobado |
| HU-014 | Reglas y premios de Baloto | Validación de 5 números únicos (1-43) y superbalota (1-16); premio según tabla de aciertos y acumulado en 5+1 | — (dominio) | Consumido por `ticketController.venderBaloto` y `sorteoController.registrarResultado` | `src/services/balotoService.js` → `validarJugada`, `calcularPremio` | `tests/baloto.test.js` → `test_jugada_aleatoria_valida`, `test_jugada_numeros_repetidos`, `test_premio_por_aciertos` | Aprobado |

## Cobertura por módulo

| Módulo | Historias cubiertas | Pruebas asociadas |
|---|---|---|
| Autenticación (`authController`, `authService`, `middlewares/auth`) | HU-001, HU-002, HU-003 | 3 |
| Sorteos (`sorteoController`, `sorteoService`) | HU-004, HU-005 | 2 |
| Tiquetes (`ticketController`, `ticketService`) | HU-006, HU-007, HU-008, HU-009, HU-010 | 7 |
| Caja (`cajaController`, `cajaService`) | HU-011, HU-012 | 2 |
| Dominio Chance (`chanceService`) | HU-013 | 4 |
| Dominio Baloto (`balotoService`) | HU-014 | 3 |
| **Total** | **14 historias** | **20 pruebas / 5 suites** |

## Evidencia de la última verificación

```text
$ npm test
PASS tests/auth.test.js
PASS tests/baloto.test.js
PASS tests/caja.test.js
PASS tests/chance.test.js
PASS tests/tickets.test.js

Test Suites: 5 passed, 5 total
Tests:       20 passed, 20 total
```

## Requisitos sin prueba automatizada (deuda declarada)

| Requisito | Motivo | Acción sugerida |
|---|---|---|
| Documentación OpenAPI (`/docs`, `/docs.json`) | Es entrega documental, no regla de negocio | Validar manualmente con `GET /docs` (HTTP 200) |
| Límite de intentos de login / bloqueo | No implementado en el alcance actual | Registrar como historia futura y añadir prueba |

## Mantenimiento de la matriz

1. Toda historia nueva debe agregar su fila y al menos un caso de prueba.
2. La función crítica debe llevar `@traceability HU-XXX` en su JSDoc.
3. Si una prueba falla, el estado QA de la fila pasa a `Fallido` hasta corregirse.
4. Ejecutar `npm test` antes de actualizar el estado de QA.
