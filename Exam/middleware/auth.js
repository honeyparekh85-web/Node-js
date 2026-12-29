const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isValidObjectId } = require('mongoose');

async function loadCurrentUser(req, res, next) {
  res.locals.currentUser = null;
  const token = req.cookies && req.cookies.token;
  if (!token) return next();

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!isValidObjectId(payload.sub)) throw new Error('Invalid token subject');
    const user = await User.findById(payload.sub).select('_id username email role');
    if (user) {
      req.user = user;
      res.locals.currentUser = user;
    } else {
      res.clearCookie('token', cookieOptions());
    }
  } catch (_error) {
    res.clearCookie('token', cookieOptions());
  }
  return next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.redirect('/login?notice=Please%20sign%20in%20to%20continue.');
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.redirect('/login?notice=Please%20sign%20in%20to%20continue.');
  }
  if (req.user.role !== 'admin') return res.status(403).render('error', {
    title: 'Access denied',
    message: 'This area is for administrators only.'
  });
  return next();
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  };
}

module.exports = { loadCurrentUser, requireAuth, requireAdmin, cookieOptions };
