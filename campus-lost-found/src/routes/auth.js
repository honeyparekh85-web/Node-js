const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { text, email } = require('../utils/validation');

const router = express.Router();
const safeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role
});

function regenerateSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = user._id.toString();
      req.session.save((saveError) => saveError ? reject(saveError) : resolve());
    });
  });
}

router.post('/register', asyncHandler(async (req, res) => {
  const name = text(req.body.name, 'Name', 2, 80);
  const normalizedEmail = email(req.body.email);
  const password = req.body.password;
  if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be 10–128 characters.' });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await User.create({ name, email: normalizedEmail, passwordHash });
    await regenerateSession(req, user);
    return res.status(201).json({ user: safeUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'An account with that email already exists.' });
    throw error;
  }
}));

router.post('/login', asyncHandler(async (req, res) => {
  let normalizedEmail;
  try {
    normalizedEmail = email(req.body.email);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  const password = req.body.password;
  if (typeof password !== 'string' || password.length > 128) {
    return res.status(400).json({ error: 'Enter your email and password.' });
  }
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  await regenerateSession(req, user);
  return res.json({ user: safeUser(user) });
}));

router.get('/me', optionalAuth, (req, res) => {
  res.json({ user: req.user ? safeUser(req.user) : null });
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('campus.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
    return res.json({ message: 'You have been signed out.' });
  });
});

router.put('/profile', requireAuth, asyncHandler(async (req, res) => {
  const name = text(req.body.name, 'Name', 2, 80);
  const normalizedEmail = email(req.body.email);
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, email: normalizedEmail },
      { new: true, runValidators: true }
    );
    return res.json({ user: safeUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That email is already in use.' });
    throw error;
  }
}));

router.post('/change-password', requireAuth, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' ||
      newPassword.length < 10 || newPassword.length > 128) {
    return res.status(400).json({ error: 'Enter your current password and a new password of 10–128 characters.' });
  }
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(400).json({ error: 'Your current password is incorrect.' });
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  return res.json({ message: 'Password updated successfully.' });
}));

module.exports = router;
