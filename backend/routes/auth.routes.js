
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const router = express.Router();

const COOKIE_NAME = 'formflow_session';
const SESSION_DURATION = 8 * 60 * 60 * 1000;

function getSessionToken(req) {
  const cookieHeader = req.headers.cookie || '';

  const cookie = cookieHeader
    .split(';')
    .map(item => item.trim())
    .find(item => item.startsWith(`${COOKIE_NAME}=`));

  if (!cookie) return null;

  try {
    return decodeURIComponent(cookie.substring(COOKIE_NAME.length + 1));
  } catch {
    return null;
  }
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION
  };
}

function publicUser(user) {
  return {
    id: user.id,
    displayName: user.display_name,
    role: user.role
  };
}

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password;

    if (!email || typeof password !== 'string' || !password) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Email and password are required.'
      });
    }

    const [users] = await db.execute(
      `SELECT id, display_name, email, password_hash, role, is_active
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email]
    );

    if (users.length === 0 || !users[0].is_active) {
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.'
      });
    }

    const user = users[0];
    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.'
      });
    }

    const token = jwt.sign(
      {
        sub: user.id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.cookie(COOKIE_NAME, token, cookieOptions());

    return res.json({
      user: publicUser(user)
    });
  } catch (error) {
    console.error('Login error:', error.message);

    return res.status(500).json({
      code: 'LOGIN_ERROR',
      message: 'Unable to log in. Please try again.'
    });
  }
});

// GET /api/auth/session
router.get('/session', async (req, res) => {
  try {
    const token = getSessionToken(req);

    if (!token) {
      return res.status(401).json({
        code: 'UNAUTHENTICATED',
        message: 'Please log in.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [users] = await db.execute(
      `SELECT id, display_name, role, is_active
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [decoded.sub]
    );

    if (users.length === 0 || !users[0].is_active) {
      res.clearCookie(COOKIE_NAME, cookieOptions());

      return res.status(401).json({
        code: 'UNAUTHENTICATED',
        message: 'Your session is no longer valid.'
      });
    }

    return res.json({
      user: publicUser(users[0])
    });
  } catch (error) {
    if (error.name !== 'JsonWebTokenError' &&
        error.name !== 'TokenExpiredError') {
      console.error('Session error:', error.message);
    }

    res.clearCookie(COOKIE_NAME, cookieOptions());

    return res.status(401).json({
      code: 'UNAUTHENTICATED',
      message: 'Please log in again.'
    });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  return res.sendStatus(204);
});

module.exports = router;
