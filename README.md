# Puesto de Chance API

API REST para la operación de un puesto de apuestas de **Chance** y **Baloto**: autenticación con JWT y roles, venta y consulta de tiquetes, anulación, liquidación y pago de premios, y cierre de caja diario por vendedor.

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)
![Jest](https://img.shields.io/badge/Test-Jest%2029-C21325?logo=jest&logoColor=white)
![OpenAPI](https://img.shields.io/badge/Docs-OpenAPI%203.0-6BA539?logo=swagger&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

---

## Descripción

El sistema modela la operación diaria de un puesto de chance:

- **ADMIN**: crea sorteos, registra resultados oficiales, consulta todos los tiquetes y la caja de cualquier vendedor.
- **VENDEDOR**: vende tiquetes de Chance y Baloto, anula sus ventas dentro de la ventana permitida, paga premios y cierra su caja.

Los datos se almacenan **en memoria** (`src/data/store.js`) y se reinician al reiniciar el servidor. El proyecto está pensado como API de práctica para aplicar documentación técnica y trazabilidad de requisitos.

> Documentación interactiva de la API: **http://localhost:3000/docs**
> Especificación OpenAPI en JSON: **http://localhost:3000/docs.json**

---

## Arquitectura

Organización por capas, de la petición HTTP hacia los datos:

```
src/
├── server.js            # Arranque HTTP (puerto configurable)
├── app.js               # Middlewares, /health, /docs y montaje de rutas
├── config/              # Variables de entorno con valores por defecto
├── routes/              # Definición de endpoints + anotaciones @openapi
├── controllers/         # Adaptación HTTP -> servicio
├── services/            # Reglas de negocio (chance, baloto, tickets, caja…)
├── middlewares/         # Autenticación JWT, roles y manejo de errores
├── data/store.js        # Persistencia en memoria + datos semilla
├── docs/swagger.js      # Especificación OpenAPI 3.0.3 y esquemas
└── utils/               # Errores de aplicación y utilidades de fechas
```

Flujo: `routes → controllers → services → data/store`.

La trazabilidad entre historias de usuario, código y pruebas está en [`docs/RTM.md`](docs/RTM.md).

---

## Prerrequisitos

- **Node.js ≥ 18** (probado con Node 24)
- **npm ≥ 9**
- Git (opcional, para clonar)

---

## Instalación paso a paso

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/ronaldmesias5/puesto_de_chance_api.git
   cd puesto_de_chance_api
   ```

2. Instalar dependencias exactas del `package-lock.json`:

   ```bash
   npm ci
   ```

   > Si no existe `package-lock.json`, usa `npm install`.

3. Crear el archivo de variables de entorno a partir del ejemplo:

   ```bash
   cp .env.example .env
   ```

   En Windows (PowerShell):

   ```powershell
   Copy-Item .env.example .env
   ```

4. Ajustar como mínimo `JWT_SECRET` en `.env`. Todas las variables son opcionales porque tienen valor por defecto:

   | Variable | Por defecto | Descripción |
   |---|---|---|
   | `PORT` | `3000` | Puerto HTTP del servidor |
   | `JWT_SECRET` | `cambiar-este-secreto` | Clave para firmar los tokens JWT |
   | `JWT_EXPIRES_IN` | `8h` | Vigencia del token |
   | `ZONA_HORARIA` | `America/Bogota` | Zona horaria para fechas de caja |
   | `MINUTOS_ANULACION` | `10` | Ventana de anulación para el vendedor |
   | `MINUTOS_CIERRE_VENTAS` | `15` | Minutos antes del sorteo en que se cierran las ventas |
   | `APUESTA_MIN_CHANCE` | `500` | Apuesta mínima de Chance |
   | `APUESTA_MAX_CHANCE` | `50000` | Apuesta máxima de Chance |
   | `VALOR_BALOTO` | `5700` | Valor por jugada de Baloto |
   | `DIAS_CADUCIDAD_PREMIO` | `365` | Días para cobrar un premio |

5. Iniciar el servidor:

   ```bash
   npm run dev
   ```

6. Verificar que responde:

   ```bash
   curl http://localhost:3000/health
   # {"estado":"ok", ...}
   ```

---

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor con recarga automática (nodemon) |
| `npm start` | Servidor en modo producción |
| `npm test` | Ejecuta toda la suite de pruebas con Jest |

---

## Endpoints

Base URL: `http://localhost:3000/api/v1`. Salvo `/health`, todos requieren `Authorization: Bearer <token>`.

| Método | Ruta | Rol | Descripción | HU |
|---|---|---|---|---|
| GET | `/health` | Público | Estado del servicio (fuera de `/api/v1`) | — |
| POST | `/api/v1/auth/login` | Público | Iniciar sesión y obtener token | HU-001 |
| GET | `/api/v1/auth/perfil` | Autenticado | Perfil del usuario del token | HU-002 |
| GET | `/api/v1/sorteos` | Autenticado | Listar sorteos (filtros `tipo`, `estado`) | HU-004 |
| GET | `/api/v1/sorteos/:id` | Autenticado | Obtener un sorteo | HU-004 |
| POST | `/api/v1/sorteos` | ADMIN | Crear sorteo | HU-004 |
| POST | `/api/v1/sorteos/:id/resultado` | ADMIN | Registrar resultado y liquidar tiquetes | HU-005 |
| POST | `/api/v1/tickets/chance` | VENDEDOR | Vender tiquete de Chance | HU-006 |
| POST | `/api/v1/tickets/baloto` | VENDEDOR | Vender tiquete de Baloto | HU-007 |
| GET | `/api/v1/tickets` | Autenticado | Listar tiquetes (filtros `fecha`, `estado`) | HU-008 |
| GET | `/api/v1/tickets/:codigo` | Autenticado | Consultar tiquete por código | HU-008 |
| POST | `/api/v1/tickets/:codigo/anular` | Autenticado | Anular tiquete (`{ "motivo": "..." }`) | HU-009 |
| POST | `/api/v1/tickets/:codigo/pagar` | VENDEDOR | Pagar premio de un tiquete ganador | HU-010 |
| GET | `/api/v1/caja/resumen` | Autenticado | Resumen de caja diario (`vendedorId` solo ADMIN) | HU-011 |
| POST | `/api/v1/caja/cierre` | VENDEDOR | Cerrar caja (`{ "efectivoReportado": n }`) | HU-012 |

Las reglas de validación de Chance y Baloto están documentadas en los servicios `chanceService` (HU-013) y `balotoService` (HU-014).

### Ejemplos rápidos

```bash
# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"usuario":"vendedor1","password":"vende123"}'

# Venta de Chance (con el token del paso anterior)
curl -X POST http://localhost:3000/api/v1/tickets/chance \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"sorteoId":1,"cliente":"Cliente demo","apuestas":[{"numero":"1234","modalidad":"DIRECTO","valor":1000}]}'

# Venta de Baloto con jugada aleatoria
curl -X POST http://localhost:3000/api/v1/tickets/baloto \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"sorteoId":3,"jugadas":[{"aleatoria":true}]}'
```

---

## Usuarios semilla

| Usuario | Contraseña | Rol | Nombre |
|---|---|---|---|
| `admin` | `admin123` | ADMIN | Administrador |
| `vendedor1` | `vende123` | VENDEDOR | Ana Pérez |
| `vendedor2` | `vende456` | VENDEDOR | Luis Gómez |

Los datos semilla se cargan automáticamente al iniciar y se pierden al reiniciar el proceso.

---

## Pruebas

```bash
npm test
```

La suite usa **Jest + Supertest** y cubre autenticación, ventas, anulación, liquidación y pago de premios, reglas de Chance/Baloto y cierre de caja. Resultado esperado: **5 suites, 20 pruebas en verde**.

Para ejecutar un archivo específico:

```bash
npx jest tests/tickets.test.js
```

---

## Documentación y trazabilidad

- **Swagger UI**: http://localhost:3000/docs
- **OpenAPI JSON**: http://localhost:3000/docs.json
- **Matriz de Trazabilidad de Requisitos (RTM)**: [`docs/RTM.md`](docs/RTM.md) — vincula cada historia de usuario con su controlador/servicio, su caso de prueba y su estado de QA.

---

## Licencia

MIT. Ver [`LICENSE`](LICENSE).
