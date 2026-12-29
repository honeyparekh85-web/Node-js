const express = require('express');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Item = require('../models/Item');
const User = require('../models/User');
const ContactMessage = require('../models/ContactMessage');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { itemInput, email } = require('../utils/validation');

const router = express.Router();

router.post('/auth/login', asyncHandler(async (req, res) => {
  let normalizedEmail;
  try {
    normalizedEmail = email(req.body.email);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  const password = req.body.password;
  if (typeof password !== 'string' || password.length > 128) {
    return res.status(400).json({ error: 'Enter your administrator email and password.' });
  }
  const user = await User.findOne({ email: normalizedEmail, role: 'admin' }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Administrator email or password is incorrect.' });
  }
  await new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = user._id.toString();
      req.session.save((saveError) => saveError ? reject(saveError) : resolve());
    });
  });
  return res.json({ user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role } });
}));

router.use(requireAuth, requireAdmin);

router.get('/stats', asyncHandler(async (_req, res) => {
  const [users, items, lost, found, returned, unreadMessages] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Item.countDocuments(),
    Item.countDocuments({ status: 'Lost' }),
    Item.countDocuments({ status: 'Found' }),
    Item.countDocuments({ status: 'Returned' }),
    ContactMessage.countDocuments({ isRead: false })
  ]);
  return res.json({ stats: { users, items, lost, found, returned, unreadMessages } });
}));

router.get('/items', asyncHandler(async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const filter = {};
  if (['Lost', 'Found', 'Returned'].includes(req.query.status)) filter.status = req.query.status;
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matcher = new RegExp(escaped, 'i');
    filter.$or = [{ title: matcher }, { location: matcher }, { category: matcher }];
  }
  const items = await Item.find(filter).sort({ createdAt: -1 }).limit(200).populate('owner', 'name email');
  return res.json({ items });
}));

router.put('/items/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Item not found.' });
  let input;
  try {
    input = itemInput(req.body);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  const item = await Item.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ error: 'Item not found.' });
  return res.json({ item });
}));

router.patch('/items/:id/status', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Item not found.' });
  if (!['Lost', 'Found', 'Returned'].includes(req.body.status)) {
    return res.status(400).json({ error: 'Choose Lost, Found, or Returned.' });
  }
  const item = await Item.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ error: 'Item not found.' });
  return res.json({ item });
}));

router.delete('/items/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Item not found.' });
  const item = await Item.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found.' });
  return res.json({ message: 'Report removed.' });
}));

router.get('/users', asyncHandler(async (_req, res) => {
  const users = await User.find().select('_id name email role isActive createdAt').sort({ createdAt: -1 }).limit(300);
  return res.json({ users });
}));

router.patch('/users/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'User not found.' });
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ error: 'You cannot deactivate your own administrator account.' });
  }
  if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ error: 'Provide an active or inactive state.' });
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'user' },
    { isActive: req.body.isActive },
    { new: true }
  ).select('_id name email role isActive createdAt');
  if (!user) return res.status(404).json({ error: 'User not found or administrator accounts cannot be changed here.' });
  return res.json({ user });
}));

router.get('/messages', asyncHandler(async (_req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(200);
  return res.json({ messages });
}));

router.patch('/messages/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Message not found.' });
  if (typeof req.body.isRead !== 'boolean') return res.status(400).json({ error: 'Provide a read state.' });
  const message = await ContactMessage.findByIdAndUpdate(req.params.id, { isRead: req.body.isRead }, { new: true });
  if (!message) return res.status(404).json({ error: 'Message not found.' });
  return res.json({ message });
}));

router.delete('/messages/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Message not found.' });
  const message = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!message) return res.status(404).json({ error: 'Message not found.' });
  return res.json({ message: 'Message deleted.' });
}));

module.exports = router;
