
const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'formflow_session';

function getSessionToken(req) {
  const cookieHeader = req.headers.cookie || '';

  const cookie = cookieHeader
    .split(';')
    .map(item => item.trim())
    .find(item => item.startsWith(`${COOKIE_NAME}=`));

  if (!cookie) return null;

  try {
    return decodeURIComponent(
      cookie.substring(COOKIE_NAME.length + 1)
    );
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  try {
    const token = getSessionToken(req);

    if (!token) {
      return res.status(401).json({
        code: 'UNAUTHENTICATED',
        message: 'Please log in.'
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.auth = {
      userId: decoded.sub,
      role: decoded.role
    };

    next();
  } catch {
    return res.status(401).json({
      code: 'UNAUTHENTICATED',
      message: 'Your session is invalid or expired.'
    });
  }
}

function requireAdmin(req, res, next) {
  if (!req.auth || req.auth.role !== 'Admin') {
    return res.status(403).json({
      code: 'FORBIDDEN',
      message: 'Admin access is required.'
    });
  }

  next();
}

function requireEditorOrAdmin(req, res, next) {
  if (
    !req.auth ||
    !['Admin', 'Editor'].includes(req.auth.role)
  ) {
    return res.status(403).json({
      code: 'FORBIDDEN',
      message: 'Editor or Admin access is required.'
    });
  }

  next();
}

module.exports = {
  requireAuth,
  requireAdmin,
  requireEditorOrAdmin
};
