const { getDb, nextId } = require('../data/store');
const AppError = require('../utils/AppError');
const { fechaLocal } = require('../utils/fechas');

/**
 * Calcula el resumen de caja de un vendedor para una fecha local.
 *
 * Suma las ventas válidas (excluye anuladas) del día, los premios pagados y
 * deriva el saldo esperado. Indica además si la caja ya fue cerrada.
 *
 * @param {number} vendedorId Identificador del vendedor.
 * @param {string} [fecha=fechaLocal()] Fecha en formato YYYY-MM-DD.
 * @returns {object} Resumen con tiquetes, ventas por tipo, pagos y saldo esperado.
 * @traceability HU-011 (Resumen de caja diario) - ver docs/RTM.md
 */
function resumen(vendedorId, fecha = fechaLocal()) {
  const db = getDb();
  const delDia = (iso) => fechaLocal(iso) === fecha;

  const tickets = db.tickets.filter((t) => t.vendedorId === vendedorId && delDia(t.creadoEn));
  const validos = tickets.filter((t) => t.estado !== 'ANULADO');
  const pagos = db.pagos.filter((p) => p.usuarioId === vendedorId && delDia(p.fecha));

  const totalVendido = validos.reduce((s, t) => s + t.total, 0);
  const totalPagado = pagos.reduce((s, p) => s + p.valor, 0);

  return {
    vendedorId,
    fecha,
    tiquetesVendidos: validos.length,
    tiquetesAnulados: tickets.length - validos.length,
    ventasChance: validos.filter((t) => t.tipo === 'CHANCE').reduce((s, t) => s + t.total, 0),
    ventasBaloto: validos.filter((t) => t.tipo === 'BALOTO').reduce((s, t) => s + t.total, 0),
    totalVendido,
    premiosPagados: pagos.length,
    totalPagado,
    saldoEsperado: totalVendido - totalPagado,
    cerrada: db.cierres.some((c) => c.vendedorId === vendedorId && c.fecha === fecha),
  };
}

/**
 * Registra el cierre de caja del día y clasifica la diferencia.
 *
 * Compara el efectivo reportado por el vendedor con el saldo esperado del
 * resumen y marca el cierre como CUADRADA, SOBRANTE o FALTANTE.
 *
 * @param {number} vendedorId Identificador del vendedor.
 * @param {object} datos Datos del cierre.
 * @param {number} datos.efectivoReportado Entero positivo contado en caja.
 * @param {string} [datos.fecha=fechaLocal()] Fecha a cerrar (YYYY-MM-DD).
 * @returns {object} Cierre registrado con diferencia y estado.
 * @throws {AppError} 400 si el efectivo no es un entero positivo; 409 si la
 *   caja de esa fecha ya fue cerrada.
 * @traceability HU-012 (Cierre de caja) - ver docs/RTM.md
 */
function cerrar(vendedorId, { efectivoReportado, fecha = fechaLocal() }) {
  if (!Number.isInteger(efectivoReportado) || efectivoReportado < 0) {
    throw new AppError('El efectivo reportado debe ser un entero positivo');
  }
  const r = resumen(vendedorId, fecha);
  if (r.cerrada) throw new AppError('La caja de ese día ya fue cerrada', 409);

  const diferencia = efectivoReportado - r.saldoEsperado;
  const cierre = {
    id: nextId('cierres'),
    ...r,
    cerrada: true,
    efectivoReportado,
    diferencia,
    estado: diferencia === 0 ? 'CUADRADA' : diferencia > 0 ? 'SOBRANTE' : 'FALTANTE',
    creadoEn: new Date().toISOString(),
  };
  getDb().cierres.push(cierre);
  return cierre;
}

module.exports = { resumen, cerrar };
