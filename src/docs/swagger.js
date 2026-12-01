const swaggerJsdoc = require('swagger-jsdoc');

/**
 * Configuración de la documentación interactiva (OpenAPI 3.0 + Swagger UI).
 *
 * Las definiciones de rutas (@openapi) viven junto a los endpoints en
 * `src/routes/index.js`; swagger-jsdoc las recolecta y las fusiona con este
 * objeto base (info, servidores, seguridad y esquemas reutilizables).
 */
const opciones = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Puesto de Chance API',
      version: '1.0.0',
      description:
        'API REST para la operación de un puesto de chance: autenticación con JWT, ' +
        'gestión de sorteos (Chance y Baloto), venta y anulación de tiquetes, pago de ' +
        'premios y cierre de caja por vendedor. Documentación generada automáticamente ' +
        'con OpenAPI 3.0 y Swagger UI.',
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      { url: 'http://localhost:3000', description: 'Servidor local de desarrollo' },
    ],
    tags: [
      { name: 'Salud', description: 'Estado del servicio' },
      { name: 'Autenticación', description: 'Inicio de sesión y perfil del usuario' },
      { name: 'Sorteos', description: 'Consulta, creación y liquidación de sorteos' },
      { name: 'Tiquetes', description: 'Venta, consulta, anulación y pago de tiquetes' },
      { name: 'Caja', description: 'Resumen y cierre de caja del vendedor' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Token JWT obtenido en POST /api/v1/auth/login',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Credenciales inválidas' },
          },
          required: ['error'],
        },
        Perfil: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 2 },
            usuario: { type: 'string', example: 'vendedor1' },
            nombre: { type: 'string', example: 'Ana Pérez' },
            rol: { type: 'string', enum: ['ADMIN', 'VENDEDOR'], example: 'VENDEDOR' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['usuario', 'password'],
          properties: {
            usuario: { type: 'string', example: 'vendedor1' },
            password: { type: 'string', format: 'password', example: 'vende123' },
          },
        },
        LoginResponse: {
          type: 'object',
          properties: {
            token: {
              type: 'string',
              example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
            },
            usuario: { $ref: '#/components/schemas/Perfil' },
          },
        },
        Sorteo: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            tipo: { type: 'string', enum: ['CHANCE', 'BALOTO'], example: 'CHANCE' },
            nombre: { type: 'string', example: 'Lotería de Bogotá' },
            fecha: { type: 'string', format: 'date-time' },
            estado: { type: 'string', enum: ['ABIERTO', 'JUGADO'], example: 'ABIERTO' },
            resultado: {
              nullable: true,
              oneOf: [
                { type: 'string', example: '1234' },
                { type: 'object' },
              ],
            },
            acumulado: { type: 'number', example: 0 },
            jugadoEn: { type: 'string', format: 'date-time', nullable: true },
          },
        },
        CrearSorteoRequest: {
          type: 'object',
          required: ['tipo', 'nombre', 'fecha'],
          properties: {
            tipo: { type: 'string', enum: ['CHANCE', 'BALOTO'], example: 'CHANCE' },
            nombre: { type: 'string', example: 'Lotería del Valle' },
            fecha: {
              type: 'string',
              format: 'date-time',
              description: 'Debe ser una fecha futura',
            },
            acumulado: {
              type: 'number',
              default: 0,
              description: 'Solo aplica para sorteos BALOTO',
            },
          },
        },
        RegistrarResultadoRequest: {
          type: 'object',
          required: ['resultado'],
          properties: {
            resultado: {
              oneOf: [
                {
                  type: 'string',
                  pattern: '^\\d{4}$',
                  example: '1234',
                  description: 'Resultado de 4 cifras para Chance',
                },
                {
                  type: 'object',
                  example: { numeros: [3, 10, 21, 30, 43], superbalota: 7 },
                  description: 'Resultado oficial de Baloto',
                },
              ],
            },
          },
        },
        ApuestaChance: {
          type: 'object',
          required: ['numero', 'valor'],
          properties: {
            numero: {
              type: 'string',
              pattern: '^\\d{1,4}$',
              example: '1234',
              description: 'Entre 1 y 4 dígitos',
            },
            modalidad: {
              type: 'string',
              enum: ['DIRECTO', 'COMBINADO'],
              default: 'DIRECTO',
            },
            valor: {
              type: 'integer',
              example: 2000,
              description: 'Múltiplo de 100 dentro del rango permitido',
            },
          },
        },
        VentaChanceRequest: {
          type: 'object',
          required: ['sorteoId', 'apuestas'],
          properties: {
            sorteoId: { type: 'integer', example: 1 },
            cliente: { type: 'string', nullable: true, example: 'Cliente mostrador' },
            apuestas: {
              type: 'array',
              minItems: 1,
              maxItems: 5,
              items: { $ref: '#/components/schemas/ApuestaChance' },
            },
          },
        },
        JugadaBaloto: {
          type: 'object',
          properties: {
            numeros: {
              type: 'array',
              minItems: 5,
              maxItems: 5,
              items: { type: 'integer', minimum: 1, maximum: 43 },
              example: [1, 2, 3, 4, 5],
            },
            superbalota: { type: 'integer', minimum: 1, maximum: 16, example: 6 },
            aleatoria: {
              type: 'boolean',
              description: 'Si es true, el sistema genera los números automáticamente',
            },
          },
        },
        VentaBalotoRequest: {
          type: 'object',
          required: ['sorteoId', 'jugadas'],
          properties: {
            sorteoId: { type: 'integer', example: 3 },
            cliente: { type: 'string', nullable: true },
            jugadas: {
              type: 'array',
              minItems: 1,
              maxItems: 10,
              items: { $ref: '#/components/schemas/JugadaBaloto' },
            },
          },
        },
        Ticket: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            codigo: { type: 'string', example: 'CH-9F3A1B2C' },
            tipo: { type: 'string', enum: ['CHANCE', 'BALOTO'] },
            sorteoId: { type: 'integer', example: 1 },
            vendedorId: { type: 'integer', example: 2 },
            cliente: { type: 'string', nullable: true },
            apuestas: { type: 'array', items: { type: 'object' } },
            jugadas: { type: 'array', items: { type: 'object' } },
            total: { type: 'number', example: 3000 },
            estado: {
              type: 'string',
              enum: ['ACTIVO', 'ANULADO', 'PAGADO', 'CADUCADO'],
              example: 'ACTIVO',
            },
            premio: { type: 'number', nullable: true, example: null },
            creadoEn: { type: 'string', format: 'date-time' },
            anulacion: { type: 'object', nullable: true },
          },
        },
        AnularTicketRequest: {
          type: 'object',
          required: ['motivo'],
          properties: {
            motivo: { type: 'string', example: 'Cliente cambió el número' },
          },
        },
        Pago: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            ticketId: { type: 'integer', example: 1 },
            codigo: { type: 'string', example: 'CH-9F3A1B2C' },
            usuarioId: { type: 'integer', example: 2 },
            valor: { type: 'number', example: 4500000 },
            fecha: { type: 'string', format: 'date-time' },
          },
        },
        CajaResumen: {
          type: 'object',
          properties: {
            vendedorId: { type: 'integer', example: 2 },
            fecha: { type: 'string', example: '2026-11-30' },
            tiquetesVendidos: { type: 'integer', example: 2 },
            tiquetesAnulados: { type: 'integer', example: 0 },
            ventasChance: { type: 'number', example: 5000 },
            ventasBaloto: { type: 'number', example: 5700 },
            totalVendido: { type: 'number', example: 10700 },
            premiosPagados: { type: 'integer', example: 0 },
            totalPagado: { type: 'number', example: 0 },
            saldoEsperado: { type: 'number', example: 10700 },
            cerrada: { type: 'boolean', example: false },
          },
        },
        CierreCajaRequest: {
          type: 'object',
          required: ['efectivoReportado'],
          properties: {
            efectivoReportado: {
              type: 'integer',
              example: 10000,
              description: 'Entero positivo',
            },
            fecha: {
              type: 'string',
              example: '2026-11-30',
              description: 'Opcional; por defecto la fecha local actual',
            },
          },
        },
        CierreCaja: {
          allOf: [
            { $ref: '#/components/schemas/CajaResumen' },
            {
              type: 'object',
              properties: {
                id: { type: 'integer', example: 1 },
                efectivoReportado: { type: 'integer', example: 10000 },
                diferencia: { type: 'number', example: -700 },
                estado: {
                  type: 'string',
                  enum: ['CUADRADA', 'SOBRANTE', 'FALTANTE'],
                  example: 'FALTANTE',
                },
                creadoEn: { type: 'string', format: 'date-time' },
              },
            },
          ],
        },
      },
      responses: {
        NoAutorizado: {
          description: 'Token ausente, inválido o expirado',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Error' } },
          },
        },
        SinPermisos: {
          description: 'El rol del usuario no permite la operación',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Error' } },
          },
        },
        NoEncontrado: {
          description: 'Recurso no encontrado',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Error' } },
          },
        },
        Conflicto: {
          description: 'Conflicto con el estado actual del recurso',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Error' } },
          },
        },
        SolicitudInvalida: {
          description: 'Datos de entrada inválidos',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Error' } },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['Salud'],
          summary: 'Estado del servicio',
          description: 'Verifica que el servidor esté en línea.',
          responses: {
            200: {
              description: 'Servicio disponible',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      estado: { type: 'string', example: 'ok' },
                      hora: {
                        type: 'string',
                        format: 'date-time',
                        example: '2026-11-30T15:00:00.000Z',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(opciones);
