const User = require('../models/User');

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }
  User.findById(req.session.userId)
    .select('_id name email role isActive')
    .then((user) => {
      if (!user || !user.isActive) {
        return req.session.destroy(() => res.status(401).json({ error: 'Your account is unavailable. Please sign in again.' }));
      }
      req.user = user;
      return next();
    })
    .catch(next);
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access is required.' });
  }
  return next();
}

function optionalAuth(req, res, next) {
  if (!req.session.userId) return next();
  User.findById(req.session.userId)
    .select('_id name email role isActive')
    .then((user) => {
      if (user && user.isActive) req.user = user;
      return next();
    })
    .catch(next);
}

module.exports = { requireAuth, requireAdmin, optionalAuth };
