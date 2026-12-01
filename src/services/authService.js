const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../data/store');
const { jwtSecret, jwtExpiresIn } = require('../config');
const AppError = require('../utils/AppError');

/**
 * Autentica a un usuario y emite un token JWT.
 *
 * Verifica la existencia del usuario, la contraseña (bcrypt) y que la cuenta
 * esté activa. Nunca retorna el hash de la contraseña.
 *
 * @param {string} usuario Nombre de usuario.
 * @param {string} password Contraseña en texto plano enviada por el cliente.
 * @returns {{ token: string, usuario: object }} Token JWT y perfil público.
 * @throws {AppError} 400 si faltan credenciales; 401 si son inválidas;
 *   403 si el usuario está inactivo.
 * @traceability HU-001 (Inicio de sesión seguro) - ver docs/RTM.md
 */
function login(usuario, password) {
  if (!usuario || !password) throw new AppError('Usuario y contraseña son obligatorios');

  const encontrado = getDb().usuarios.find((u) => u.usuario === usuario);
  if (!encontrado || !bcrypt.compareSync(password, encontrado.password)) {
    throw new AppError('Credenciales inválidas', 401);
  }
  if (!encontrado.activo) throw new AppError('Usuario inactivo', 403);

  const token = jwt.sign({ id: encontrado.id, rol: encontrado.rol }, jwtSecret, { expiresIn: jwtExpiresIn });
  return { token, usuario: perfil(encontrado) };
}

function perfil(u) {
  return { id: u.id, usuario: u.usuario, nombre: u.nombre, rol: u.rol };
}

function buscarPorId(id) {
  return getDb().usuarios.find((u) => u.id === id);
}

module.exports = { login, perfil, buscarPorId };
