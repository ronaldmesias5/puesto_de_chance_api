const crypto = require('crypto');
const { getDb, nextId } = require('../data/store');
const AppError = require('../utils/AppError');
const chance = require('./chanceService');
const baloto = require('./balotoService');
const sorteos = require('./sorteoService');
const { valorBaloto, minutosAnulacion, diasCaducidadPremio } = require('../config');
const { minutosEntre, diasEntre } = require('../utils/fechas');

function generarCodigo(tipo) {
  const prefijo = tipo === 'CHANCE' ? 'CH' : 'BL';
  return `${prefijo}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function guardar(ticket) {
  getDb().tickets.push(ticket);
  return ticket;
}

/**
 * Registra la venta de un tiquete de Chance.
 *
 * Valida el sorteo y cada apuesta antes de persistir el tiquete en el almacén
 * en memoria. El total se calcula sumando el valor de las apuestas válidas.
 *
 * @param {{ id: number }} vendedor Usuario autenticado con rol VENDEDOR.
 * @param {object} datos Datos de la venta.
 * @param {number} datos.sorteoId Identificador del sorteo de tipo CHANCE.
 * @param {Array<object>} datos.apuestas Entre 1 y 5 apuestas a validar.
 * @param {string} [datos.cliente] Nombre o referencia del cliente.
 * @returns {object} Tiquete creado con código, total y estado ACTIVO.
 * @throws {AppError} 404 si el sorteo no existe; 409 si el sorteo no admite ventas;
 *   400 si la cantidad o el contenido de las apuestas es inválido.
 * @traceability HU-006 (Venta de tiquete de Chance) - ver docs/RTM.md
 */
function venderChance(vendedor, { sorteoId, apuestas, cliente }) {
  const sorteo = sorteos.obtener(sorteoId);
  sorteos.verificarVentaPermitida(sorteo, 'CHANCE');

  if (!Array.isArray(apuestas) || apuestas.length === 0 || apuestas.length > 5) {
    throw new AppError('Un tiquete de chance debe tener entre 1 y 5 apuestas');
  }
  const validas = apuestas.map(chance.validarApuesta);

  return guardar({
    id: nextId('tickets'),
    codigo: generarCodigo('CHANCE'),
    tipo: 'CHANCE',
    sorteoId: sorteo.id,
    vendedorId: vendedor.id,
    cliente: cliente || null,
    apuestas: validas,
    total: validas.reduce((s, a) => s + a.valor, 0),
    estado: 'ACTIVO',
    premio: null,
    creadoEn: new Date().toISOString(),
  });
}

/**
 * Registra la venta de un tiquete de Baloto.
 *
 * Acepta jugadas manuales o aleatorias (`{ aleatoria: true }`) y calcula el
 * total multiplicando la cantidad de jugadas por el valor unitario configurado.
 *
 * @param {{ id: number }} vendedor Usuario autenticado con rol VENDEDOR.
 * @param {object} datos Datos de la venta.
 * @param {number} datos.sorteoId Identificador del sorteo de tipo BALOTO.
 * @param {Array<object>} datos.jugadas Entre 1 y 10 jugadas a validar.
 * @param {string} [datos.cliente] Nombre o referencia del cliente.
 * @returns {object} Tiquete creado con código, total y estado ACTIVO.
 * @throws {AppError} 404 si el sorteo no existe; 409 si el sorteo no admite ventas;
 *   400 si la cantidad o el contenido de las jugadas es inválido.
 * @traceability HU-007 (Venta de tiquete de Baloto) - ver docs/RTM.md
 */
function venderBaloto(vendedor, { sorteoId, jugadas, cliente }) {
  const sorteo = sorteos.obtener(sorteoId);
  sorteos.verificarVentaPermitida(sorteo, 'BALOTO');

  if (!Array.isArray(jugadas) || jugadas.length === 0 || jugadas.length > 10) {
    throw new AppError('Un tiquete de Baloto debe tener entre 1 y 10 jugadas');
  }
  const validas = jugadas.map(baloto.validarJugada);

  return guardar({
    id: nextId('tickets'),
    codigo: generarCodigo('BALOTO'),
    tipo: 'BALOTO',
    sorteoId: sorteo.id,
    vendedorId: vendedor.id,
    cliente: cliente || null,
    jugadas: validas,
    total: validas.length * valorBaloto,
    estado: 'ACTIVO',
    premio: null,
    creadoEn: new Date().toISOString(),
  });
}

function buscar(codigo) {
  const ticket = getDb().tickets.find((t) => t.codigo === codigo);
  if (!ticket) throw new AppError('Tiquete no encontrado', 404);
  return ticket;
}

function listar(usuario, { fecha, estado } = {}) {
  return getDb().tickets.filter((t) =>
    (usuario.rol === 'ADMIN' || t.vendedorId === usuario.id) &&
    (!estado || t.estado === estado) &&
    (!fecha || t.creadoEn.startsWith(fecha)));
}

function consultar(codigo) {
  const ticket = buscar(codigo);
  const sorteo = sorteos.obtener(ticket.sorteoId);
  return {
    ...ticket,
    sorteo: { id: sorteo.id, nombre: sorteo.nombre, fecha: sorteo.fecha, estado: sorteo.estado, resultado: sorteo.resultado },
    ganador: sorteo.estado === 'JUGADO' ? ticket.premio > 0 : null,
  };
}

/**
 * Anula un tiquete ACTIVO aplicando las reglas de propiedad y de tiempo.
 *
 * Un VENDEDOR solo puede anular tiquetes propios dentro de la ventana de
 * anulación; un ADMIN puede anular cualquiera mientras el sorteo no se haya
 * jugado. La anulación queda auditada con usuario, motivo y fecha.
 *
 * @param {string} codigo Código único del tiquete (ej. CH-9F3A1B2C).
 * @param {{ id: number, rol: string }} usuario Usuario que ejecuta la anulación.
 * @param {string} motivo Justificación obligatoria de la anulación.
 * @returns {object} Tiquete actualizado con estado ANULADO.
 * @throws {AppError} 404 si no existe; 403 si es de otro vendedor; 409 si el
 *   tiquete no está ACTIVO, el sorteo ya se jugó o se superó el tiempo; 400 sin motivo.
 * @traceability HU-009 (Anulación de tiquete) - ver docs/RTM.md
 */
function anular(codigo, usuario, motivo) {
  const ticket = buscar(codigo);

  if (usuario.rol !== 'ADMIN' && ticket.vendedorId !== usuario.id) {
    throw new AppError('No puede anular tiquetes de otro vendedor', 403);
  }
  if (ticket.estado !== 'ACTIVO') throw new AppError(`El tiquete está ${ticket.estado}`, 409);
  if (sorteos.obtener(ticket.sorteoId).estado === 'JUGADO') {
    throw new AppError('No se puede anular un tiquete de un sorteo jugado', 409);
  }
  if (usuario.rol !== 'ADMIN' && minutosEntre(ticket.creadoEn) > minutosAnulacion) {
    throw new AppError(`Solo se puede anular dentro de los ${minutosAnulacion} minutos siguientes a la venta`, 409);
  }
  if (!motivo) throw new AppError('Debe indicar el motivo de anulación');

  ticket.estado = 'ANULADO';
  ticket.anulacion = { usuarioId: usuario.id, motivo, fecha: new Date().toISOString() };
  return ticket;
}

/**
 * Registra el pago del premio de un tiquete ganador.
 *
 * Verifica que el sorteo esté jugado, que el tiquete tenga premio, que no haya
 * sido pagado antes y que no haya superado la caducidad configurada.
 *
 * @param {string} codigo Código único del tiquete.
 * @param {{ id: number }} usuario Usuario VENDEDOR que entrega el premio.
 * @returns {object} Pago registrado con valor, código y fecha.
 * @throws {AppError} 404 si no existe; 409 si el sorteo no se jugó, ya se pagó,
 *   no hay premio o el tiquete no está ACTIVO; 410 si el premio está caducado.
 * @traceability HU-010 (Pago de premio) - ver docs/RTM.md
 */
function pagarPremio(codigo, usuario) {
  const ticket = buscar(codigo);
  const sorteo = sorteos.obtener(ticket.sorteoId);

  if (sorteo.estado !== 'JUGADO') throw new AppError('El sorteo aún no se ha jugado', 409);
  if (ticket.estado === 'PAGADO') throw new AppError('El premio ya fue pagado', 409);
  if (ticket.estado !== 'ACTIVO') throw new AppError(`El tiquete está ${ticket.estado}`, 409);
  if (!ticket.premio) throw new AppError('El tiquete no tiene premio', 409);
  if (diasEntre(sorteo.jugadoEn) > diasCaducidadPremio) {
    ticket.estado = 'CADUCADO';
    throw new AppError('El premio está caducado', 410);
  }

  const pago = {
    id: nextId('pagos'),
    ticketId: ticket.id,
    codigo: ticket.codigo,
    usuarioId: usuario.id,
    valor: ticket.premio,
    fecha: new Date().toISOString(),
  };
  getDb().pagos.push(pago);
  ticket.estado = 'PAGADO';
  return pago;
}

module.exports = { venderChance, venderBaloto, consultar, listar, anular, pagarPremio };
