const { Router } = require('express');
const { autenticar, permitir } = require('../middlewares/auth');
const auth = require('../controllers/authController');
const sorteos = require('../controllers/sorteoController');
const tickets = require('../controllers/ticketController');
const caja = require('../controllers/cajaController');

const router = Router();

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Autenticación]
 *     summary: Iniciar sesión
 *     description: Valida credenciales y retorna un token JWT junto con el perfil.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Autenticación exitosa
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       400:
 *         $ref: '#/components/responses/SolicitudInvalida'
 *       401:
 *         description: Credenciales inválidas
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Usuario inactivo
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/auth/login', auth.login);

/**
 * @openapi
 * /auth/perfil:
 *   get:
 *     tags: [Autenticación]
 *     summary: Perfil del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Datos del usuario
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Perfil'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 */
router.get('/auth/perfil', autenticar, auth.perfil);

/**
 * @openapi
 * /sorteos:
 *   get:
 *     tags: [Sorteos]
 *     summary: Listar sorteos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: tipo
 *         schema:
 *           type: string
 *           enum: [CHANCE, BALOTO]
 *       - in: query
 *         name: estado
 *         schema:
 *           type: string
 *           enum: [ABIERTO, JUGADO]
 *     responses:
 *       200:
 *         description: Lista de sorteos
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Sorteo'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 */
router.get('/sorteos', autenticar, sorteos.listar);

/**
 * @openapi
 * /sorteos/{id}:
 *   get:
 *     tags: [Sorteos]
 *     summary: Obtener un sorteo por id
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Sorteo encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Sorteo'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 */
router.get('/sorteos/:id', autenticar, sorteos.obtener);

/**
 * @openapi
 * /sorteos:
 *   post:
 *     tags: [Sorteos]
 *     summary: Crear sorteo (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CrearSorteoRequest'
 *     responses:
 *       201:
 *         description: Sorteo creado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Sorteo'
 *       400:
 *         $ref: '#/components/responses/SolicitudInvalida'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       403:
 *         $ref: '#/components/responses/SinPermisos'
 */
router.post('/sorteos', autenticar, permitir('ADMIN'), sorteos.crear);

/**
 * @openapi
 * /sorteos/{id}/resultado:
 *   post:
 *     tags: [Sorteos]
 *     summary: Registrar resultado y liquidar tiquetes (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegistrarResultadoRequest'
 *     responses:
 *       200:
 *         description: Sorteo jugado y tiquetes liquidados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Sorteo'
 *       400:
 *         $ref: '#/components/responses/SolicitudInvalida'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       403:
 *         $ref: '#/components/responses/SinPermisos'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         $ref: '#/components/responses/Conflicto'
 */
router.post('/sorteos/:id/resultado', autenticar, permitir('ADMIN'), sorteos.registrarResultado);

/**
 * @openapi
 * /tickets/chance:
 *   post:
 *     tags: [Tiquetes]
 *     summary: Vender tiquete de Chance (solo VENDEDOR)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/VentaChanceRequest'
 *     responses:
 *       201:
 *         description: Tiquete de Chance creado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ticket'
 *       400:
 *         $ref: '#/components/responses/SolicitudInvalida'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       403:
 *         $ref: '#/components/responses/SinPermisos'
 *       409:
 *         $ref: '#/components/responses/Conflicto'
 */
router.post('/tickets/chance', autenticar, permitir('VENDEDOR'), tickets.venderChance);

/**
 * @openapi
 * /tickets/baloto:
 *   post:
 *     tags: [Tiquetes]
 *     summary: Vender tiquete de Baloto (solo VENDEDOR)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/VentaBalotoRequest'
 *     responses:
 *       201:
 *         description: Tiquete de Baloto creado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ticket'
 *       400:
 *         $ref: '#/components/responses/SolicitudInvalida'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       403:
 *         $ref: '#/components/responses/SinPermisos'
 *       409:
 *         $ref: '#/components/responses/Conflicto'
 */
router.post('/tickets/baloto', autenticar, permitir('VENDEDOR'), tickets.venderBaloto);

/**
 * @openapi
 * /tickets:
 *   get:
 *     tags: [Tiquetes]
 *     summary: Listar tiquetes
 *     description: El ADMIN ve todos los tiquetes; un VENDEDOR solo los propios.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           example: '2026-11-30'
 *       - in: query
 *         name: estado
 *         schema:
 *           type: string
 *           enum: [ACTIVO, ANULADO, PAGADO, CADUCADO]
 *     responses:
 *       200:
 *         description: Lista de tiquetes
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Ticket'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 */
router.get('/tickets', autenticar, tickets.listar);

/**
 * @openapi
 * /tickets/{codigo}:
 *   get:
 *     tags: [Tiquetes]
 *     summary: Consultar tiquete por código
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: codigo
 *         required: true
 *         schema:
 *           type: string
 *           example: CH-9F3A1B2C
 *     responses:
 *       200:
 *         description: Tiquete con datos del sorteo y si resultó ganador
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ticket'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 */
router.get('/tickets/:codigo', autenticar, tickets.consultar);

/**
 * @openapi
 * /tickets/{codigo}/anular:
 *   post:
 *     tags: [Tiquetes]
 *     summary: Anular tiquete
 *     description: El ADMIN puede anular en cualquier momento; el VENDEDOR solo sus tiquetes dentro del tiempo de anulación.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: codigo
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AnularTicketRequest'
 *     responses:
 *       200:
 *         description: Tiquete anulado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ticket'
 *       400:
 *         $ref: '#/components/responses/SolicitudInvalida'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       403:
 *         $ref: '#/components/responses/SinPermisos'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         $ref: '#/components/responses/Conflicto'
 */
router.post('/tickets/:codigo/anular', autenticar, tickets.anular);

/**
 * @openapi
 * /tickets/{codigo}/pagar:
 *   post:
 *     tags: [Tiquetes]
 *     summary: Pagar premio (solo VENDEDOR)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: codigo
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Pago registrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Pago'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       403:
 *         $ref: '#/components/responses/SinPermisos'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         $ref: '#/components/responses/Conflicto'
 *       410:
 *         description: El premio está caducado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/tickets/:codigo/pagar', autenticar, permitir('VENDEDOR'), tickets.pagar);

/**
 * @openapi
 * /caja/resumen:
 *   get:
 *     tags: [Caja]
 *     summary: Resumen de caja diario
 *     description: Un VENDEDOR consulta su propia caja; el ADMIN puede indicar vendedorId.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: vendedorId
 *         schema:
 *           type: integer
 *         description: Solo ADMIN
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           example: '2026-11-30'
 *     responses:
 *       200:
 *         description: Resumen de caja
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CajaResumen'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 */
router.get('/caja/resumen', autenticar, caja.resumen);

/**
 * @openapi
 * /caja/cierre:
 *   post:
 *     tags: [Caja]
 *     summary: Cerrar caja del día (solo VENDEDOR)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CierreCajaRequest'
 *     responses:
 *       201:
 *         description: Cierre de caja registrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CierreCaja'
 *       400:
 *         $ref: '#/components/responses/SolicitudInvalida'
 *       401:
 *         $ref: '#/components/responses/NoAutorizado'
 *       403:
 *         $ref: '#/components/responses/SinPermisos'
 *       409:
 *         $ref: '#/components/responses/Conflicto'
 */
router.post('/caja/cierre', autenticar, permitir('VENDEDOR'), caja.cerrar);

module.exports = router;
