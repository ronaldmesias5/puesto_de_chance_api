const AppError = require('../utils/AppError');

const MAX_NUMERO = 43;
const MAX_SUPERBALOTA = 16;

const PREMIOS = {
  '5+1': 'ACUMULADO',
  '5+0': 50000000,
  '4+1': 2000000,
  '4+0': 150000,
  '3+1': 40000,
  '3+0': 12000,
  '2+1': 9000,
  '1+1': 5700,
  '0+1': 5700,
};

function aleatorioEntre(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generarAleatoria() {
  const numeros = new Set();
  while (numeros.size < 5) numeros.add(aleatorioEntre(1, MAX_NUMERO));
  return {
    numeros: [...numeros].sort((a, b) => a - b),
    superbalota: aleatorioEntre(1, MAX_SUPERBALOTA),
  };
}

/**
 * Valida y normaliza una jugada de Baloto.
 *
 * Si la jugada pide `aleatoria: true`, se genera automáticamente. En caso
 * contrario exige exactamente 5 números únicos entre 1 y 43 y una superbalota
 * entre 1 y 16. Los números se devuelven ordenados.
 *
 * @param {object} jugada Jugada recibida del cliente.
 * @param {number[]} [jugada.numeros] Cinco números distintos (1-43).
 * @param {number} [jugada.superbalota] Superbalota (1-16).
 * @param {boolean} [jugada.aleatoria] Genera la jugada automáticamente.
 * @returns {{ numeros: number[], superbalota: number }} Jugada normalizada.
 * @throws {AppError} 400 cuando la cantidad, el rango o la unicidad es inválida.
 * @traceability HU-014 (Reglas y cálculo de premios de Baloto) - ver docs/RTM.md
 */
function validarJugada(jugada) {
  if (jugada && jugada.aleatoria === true) return generarAleatoria();

  const { numeros, superbalota } = jugada || {};
  if (!Array.isArray(numeros) || numeros.length !== 5) {
    throw new AppError('Cada jugada debe tener exactamente 5 números');
  }
  if (!numeros.every((n) => Number.isInteger(n) && n >= 1 && n <= MAX_NUMERO)) {
    throw new AppError(`Los números deben estar entre 1 y ${MAX_NUMERO}`);
  }
  if (new Set(numeros).size !== 5) {
    throw new AppError('Los números de una jugada no se pueden repetir');
  }
  if (!Number.isInteger(superbalota) || superbalota < 1 || superbalota > MAX_SUPERBALOTA) {
    throw new AppError(`La superbalota debe estar entre 1 y ${MAX_SUPERBALOTA}`);
  }
  return { numeros: [...numeros].sort((a, b) => a - b), superbalota };
}

/**
 * Calcula el premio de una jugada de Baloto según aciertos y superbalota.
 *
 * La tabla PREMIOS define el valor para cada combinación `aciertos+superbalota`.
 * El premio mayor (`5+1`) entrega el acumulado del sorteo.
 *
 * @param {{ numeros: number[], superbalota: number }} jugada Jugada validada.
 * @param {{ numeros: number[], superbalota: number }} resultado Resultado oficial.
 * @param {number} [acumulado=0] Acumulado vigente para el premio mayor.
 * @returns {number} Valor del premio (0 si no hay combinación premiada).
 * @traceability HU-014 (Reglas y cálculo de premios de Baloto) - ver docs/RTM.md
 */
function calcularPremio(jugada, resultado, acumulado = 0) {
  const aciertos = jugada.numeros.filter((n) => resultado.numeros.includes(n)).length;
  const sb = jugada.superbalota === resultado.superbalota ? 1 : 0;
  const premio = PREMIOS[`${aciertos}+${sb}`];
  if (!premio) return 0;
  return premio === 'ACUMULADO' ? acumulado : premio;
}

module.exports = { validarJugada, calcularPremio, generarAleatoria, PREMIOS };
