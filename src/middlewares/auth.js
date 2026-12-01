const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { buscarPorId } = require('../services/authService');
const AppError = require('../utils/AppError');

/**
 * Middleware de autenticación por token JWT (Bearer).
 *
 * Extrae el token del header Authorization, lo verifica y carga el usuario
 * activo en `req.usuario` para los siguientes middlewares y controladores.
 *
 * @param {import('express').Request} req Petición HTTP.
 * @param {import('express').Response} res Respuesta HTTP.
 * @param {import('express').NextFunction} next Siguiente middleware.
 * @returns {void}
 * @throws {AppError} 401 si el token falta, es inválido/expirado o el usuario
 *   no existe o está inactivo.
 * @traceability HU-002 (Protección de rutas autenticadas) - ver docs/RTM.md
 */
function autenticar(req, res, next) {
  const [esquema, token] = (req.headers.authorization || '').split(' ');
  if (esquema !== 'Bearer' || !token) return next(new AppError('Token requerido', 401));

  try {
    const payload = jwt.verify(token, jwtSecret);
    const usuario = buscarPorId(payload.id);
    if (!usuario || !usuario.activo) return next(new AppError('Usuario no válido', 401));
    req.usuario = usuario;
    next();
  } catch (e) {
    next(new AppError('Token inválido o expirado', 401));
  }
}

/**
 * Middleware de autorización por roles.
 *
 * @param {...string} roles Roles permitidos (ADMIN, VENDEDOR).
 * @returns {import('express').RequestHandler} Middleware que continúa si el
 *   rol del usuario autenticado está permitido.
 * @throws {AppError} 403 si el rol no está autorizado.
 * @traceability HU-003 (Control de acceso por roles) - ver docs/RTM.md
 */
const permitir = (...roles) => (req, res, next) =>
  roles.includes(req.usuario.rol) ? next() : next(new AppError('No tiene permisos para esta acción', 403));

module.exports = { autenticar, permitir };
