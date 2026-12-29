const express = require('express');
const mongoose = require('mongoose');
const Item = require('../models/Item');
const { requireAuth } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { itemInput, statuses, categories } = require('../utils/validation');

const router = express.Router();

function parseItem(body, res) {
  try {
    return itemInput(body);
  } catch (error) {
    res.status(400).json({ error: error.message });
    return null;
  }
}

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matcher = new RegExp(escaped, 'i');
    filter.$or = [{ title: matcher }, { description: matcher }, { location: matcher }, { category: matcher }];
  }
  if (categories.includes(req.query.category)) filter.category = req.query.category;
  if (statuses.includes(req.query.status)) filter.status = req.query.status;
  const items = await Item.find(filter)
    .sort({ createdAt: -1 })
    .limit(60)
    .populate('owner', 'name');
  return res.json({ items });
}));

router.use(requireAuth);

router.get('/mine', asyncHandler(async (req, res) => {
  const items = await Item.find({ owner: req.user._id }).sort({ createdAt: -1 });
  return res.json({ items });
}));

router.post('/', asyncHandler(async (req, res) => {
  const input = parseItem(req.body, res);
  if (!input) return;
  const item = await Item.create({ ...input, owner: req.user._id });
  return res.status(201).json({ item });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Item not found.' });
  const item = await Item.findOne({ _id: req.params.id, owner: req.user._id });
  if (!item) return res.status(404).json({ error: 'Item not found.' });
  return res.json({ item });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Item not found.' });
  const input = parseItem(req.body, res);
  if (!input) return;
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    input,
    { new: true, runValidators: true }
  );
  if (!item) return res.status(404).json({ error: 'Item not found or you do not have permission to change it.' });
  return res.json({ item });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Item not found.' });
  const item = await Item.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!item) return res.status(404).json({ error: 'Item not found or you do not have permission to remove it.' });
  return res.json({ message: 'Report deleted.' });
}));

module.exports = router;
