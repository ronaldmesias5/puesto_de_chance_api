const { getDb, nextId } = require('../data/store');
const AppError = require('../utils/AppError');
const chance = require('./chanceService');
const baloto = require('./balotoService');
const { minutosCierreVentas } = require('../config');
const { minutosEntre } = require('../utils/fechas');

const TIPOS = ['CHANCE', 'BALOTO'];

function listar({ tipo, estado } = {}) {
  return getDb().sorteos.filter((s) => (!tipo || s.tipo === tipo) && (!estado || s.estado === estado));
}

function obtener(id) {
  const sorteo = getDb().sorteos.find((s) => s.id === Number(id));
  if (!sorteo) throw new AppError('Sorteo no encontrado', 404);
  return sorteo;
}

/**
 * Crea un nuevo sorteo de tipo CHANCE o BALOTO.
 *
 * Valida el tipo, el nombre y que la fecha sea futura. El acumulado solo se
 * conserva para sorteos de tipo BALOTO.
 *
 * @param {object} datos Datos del sorteo.
 * @param {'CHANCE'|'BALOTO'} datos.tipo Tipo de sorteo.
 * @param {string} datos.nombre Nombre del sorteo.
 * @param {string} datos.fecha Fecha y hora futura del sorteo (ISO 8601).
 * @param {number} [datos.acumulado=0] Acumulado inicial (solo BALOTO).
 * @returns {object} Sorteo creado en estado ABIERTO.
 * @throws {AppError} 400 si el tipo, el nombre o la fecha son inválidos.
 * @traceability HU-004 (Creación de sorteo por el administrador) - ver docs/RTM.md
 */
function crear({ tipo, nombre, fecha, acumulado = 0 }) {
  if (!TIPOS.includes(tipo)) throw new AppError('Tipo de sorteo inválido');
  if (!nombre) throw new AppError('El nombre es obligatorio');
  if (!fecha || Number.isNaN(Date.parse(fecha))) throw new AppError('Fecha inválida');
  if (new Date(fecha) <= new Date()) throw new AppError('La fecha del sorteo debe ser futura');

  const sorteo = {
    id: nextId('sorteos'),
    tipo,
    nombre,
    fecha: new Date(fecha).toISOString(),
    estado: 'ABIERTO',
    resultado: null,
    acumulado: tipo === 'BALOTO' ? acumulado : 0,
  };
  getDb().sorteos.push(sorteo);
  return sorteo;
}

/**
 * Verifica que un sorteo admita ventas para el tipo de tiquete solicitado.
 *
 * @param {object} sorteo Sorteo consultado.
 * @param {'CHANCE'|'BALOTO'} tipoEsperado Tipo de tiquete que se intenta vender.
 * @throws {AppError} 400 si el tipo no coincide; 409 si el sorteo no está
 *   ABIERTO o si ya se superó la hora de cierre de ventas.
 * @traceability HU-006 / HU-007 (Venta de tiquetes) - ver docs/RTM.md
 */
function verificarVentaPermitida(sorteo, tipoEsperado) {
  if (sorteo.tipo !== tipoEsperado) throw new AppError(`El sorteo no es de tipo ${tipoEsperado}`);
  if (sorteo.estado !== 'ABIERTO') throw new AppError('El sorteo no está abierto para ventas', 409);
  if (minutosEntre(new Date(), sorteo.fecha) < minutosCierreVentas) {
    throw new AppError('Las ventas para este sorteo ya cerraron', 409);
  }
}

/**
 * Registra el resultado oficial de un sorteo y liquida los tiquetes activos.
 *
 * Marca el sorteo como JUGADO, valida el resultado según el tipo y recorre los
 * tiquetes ACTIVOS asociados para calcular y asignar sus premios.
 *
 * @param {number|string} id Identificador del sorteo.
 * @param {string|object} resultado Resultado de 4 cifras (Chance) o jugada
 *   oficial con números y superbalota (Baloto).
 * @returns {object} Sorteo actualizado con resultado, estado JUGADO y fecha.
 * @throws {AppError} 404 si el sorteo no existe; 409 si ya tiene resultado;
 *   400 si el resultado no cumple el formato del tipo.
 * @traceability HU-005 (Registro de resultado y liquidación) - ver docs/RTM.md
 */
function registrarResultado(id, resultado) {
  const sorteo = obtener(id);
  if (sorteo.estado === 'JUGADO') throw new AppError('El sorteo ya tiene resultado', 409);

  sorteo.resultado = sorteo.tipo === 'CHANCE'
    ? chance.validarResultado(resultado)
    : baloto.validarJugada(resultado);
  sorteo.estado = 'JUGADO';
  sorteo.jugadoEn = new Date().toISOString();

  getDb().tickets
    .filter((t) => t.sorteoId === sorteo.id && t.estado === 'ACTIVO')
    .forEach((t) => liquidarTicket(t, sorteo));

  return sorteo;
}

function liquidarTicket(ticket, sorteo) {
  if (sorteo.tipo === 'CHANCE') {
    ticket.apuestas.forEach((a) => { a.premio = chance.calcularPremio(a, sorteo.resultado); });
    ticket.premio = ticket.apuestas.reduce((s, a) => s + a.premio, 0);
  } else {
    ticket.jugadas.forEach((j) => { j.premio = baloto.calcularPremio(j, sorteo.resultado, sorteo.acumulado); });
    ticket.premio = ticket.jugadas.reduce((s, j) => s + j.premio, 0);
  }
}

module.exports = { listar, obtener, crear, registrarResultado, verificarVentaPermitida };
