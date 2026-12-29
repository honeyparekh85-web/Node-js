const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { cookieOptions } = require('../middleware/auth');

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validateCredentials({ username, email, password }, includeUsername) {
  const issues = [];
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUsername = String(username || '').trim();
  const cleanPassword = String(password || '');
  if (includeUsername && (cleanUsername.length < 2 || cleanUsername.length > 30)) {
    issues.push('Username must be between 2 and 30 characters.');
  }
  if (!validEmail(cleanEmail) || cleanEmail.length > 254) issues.push('Enter a valid email address.');
  if (cleanPassword.length < 8 || cleanPassword.length > 128) {
    issues.push('Password must be between 8 and 128 characters.');
  }
  return { issues, cleanEmail, cleanUsername, cleanPassword };
}

function signInToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function renderAuth(res, template, title, error) {
  return res.status(error ? 400 : 200).render(template, { title, error });
}

async function showRegister(_req, res) {
  return res.render('register', { title: 'Join the journal', error: null });
}

async function register(req, res, next) {
  const values = validateCredentials(req.body, true);
  if (values.issues.length) return renderAuth(res, 'register', 'Join the journal', values.issues[0]);
  try {
    const passwordHash = await bcrypt.hash(values.cleanPassword, 12);
    const user = await User.create({
      username: values.cleanUsername,
      email: values.cleanEmail,
      passwordHash,
      role: 'user'
    });
    res.cookie('token', signInToken(user), { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
    return res.redirect('/');
  } catch (error) {
    if (error.code === 11000) return renderAuth(res, 'register', 'Join the journal', 'That email is already registered.');
    return next(error);
  }
}

function showLogin(_req, res) {
  return res.render('login', { title: 'Welcome back', error: null });
}

async function login(req, res, next) {
  const values = validateCredentials(req.body, false);
  if (values.issues.length) return renderAuth(res, 'login', 'Welcome back', values.issues[0]);
  try {
    const user = await User.findOne({ email: values.cleanEmail }).select('+passwordHash');
    const matches = user && await bcrypt.compare(values.cleanPassword, user.passwordHash);
    if (!matches) return renderAuth(res, 'login', 'Welcome back', 'Email or password is incorrect.');
    res.cookie('token', signInToken(user), { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
    return res.redirect(user.role === 'admin' ? '/admin' : '/');
  } catch (error) {
    return next(error);
  }
}

function logout(_req, res) {
  res.clearCookie('token', cookieOptions());
  return res.redirect('/');
}

module.exports = { showRegister, register, showLogin, login, logout, validateCredentials };
