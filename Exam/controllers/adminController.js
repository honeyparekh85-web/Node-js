const mongoose = require('mongoose');
const User = require('../models/User');
const Article = require('../models/Article');
const Comment = require('../models/Comment');

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

function escapedRegex(value) {
  return new RegExp(String(value || '').trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

async function dashboard(_req, res, next) {
  try {
    const [users, articles, comments, recentArticles, recentComments] = await Promise.all([
      User.countDocuments(),
      Article.countDocuments(),
      Comment.countDocuments(),
      Article.find().populate('author', 'username').sort({ createdAt: -1 }).limit(5).lean(),
      Comment.find().populate('author', 'username').populate('article', 'title').sort({ createdAt: -1 }).limit(5).lean()
    ]);
    return res.render('admin/dashboard', {
      title: 'Admin dashboard',
      stats: { users, articles, comments },
      recentArticles,
      recentComments
    });
  } catch (error) { return next(error); }
}

async function users(req, res, next) {
  try {
    const search = String(req.query.q || '').trim().slice(0, 80);
    const filter = search ? { $or: [{ username: escapedRegex(search) }, { email: escapedRegex(search) }] } : {};
    const records = await User.find(filter).select('_id username email role createdAt').sort({ createdAt: -1 }).limit(100).lean();
    return res.render('admin/users', { title: 'Manage users', users: records, search });
  } catch (error) { return next(error); }
}

async function updateRole(req, res, next) {
  if (!isValidId(req.params.id)) return res.status(404).render('error', { title: 'Not found', message: 'That user does not exist.' });
  const role = String(req.body.role || '');
  if (!['user', 'admin'].includes(role)) return res.status(400).render('error', { title: 'Invalid role', message: 'Choose a valid user role.' });
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).render('error', { title: 'Action not allowed', message: 'You cannot change your own administrator role.' });
  }
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
    if (!user) return res.status(404).render('error', { title: 'Not found', message: 'That user does not exist.' });
    return res.redirect('/admin/users');
  } catch (error) { return next(error); }
}

async function deleteUser(req, res, next) {
  if (!isValidId(req.params.id)) return res.status(404).render('error', { title: 'Not found', message: 'That user does not exist.' });
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).render('error', { title: 'Action not allowed', message: 'You cannot delete your own account while signed in.' });
  }
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).render('error', { title: 'Not found', message: 'That user does not exist.' });
    if (user.role === 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) {
      return res.status(400).render('error', { title: 'Action not allowed', message: 'The last administrator account cannot be deleted.' });
    }
    const authoredArticleIds = await Article.find({ author: user._id }).distinct('_id');
    await Promise.all([
      Article.deleteMany({ _id: { $in: authoredArticleIds } }),
      Comment.deleteMany({ $or: [{ author: user._id }, { article: { $in: authoredArticleIds } }] })
    ]);
    await user.deleteOne();
    return res.redirect('/admin/users');
  } catch (error) { return next(error); }
}

async function articles(_req, res, next) {
  try {
    const records = await Article.find().populate('author', 'username email').sort({ createdAt: -1 }).limit(100).lean();
    return res.render('admin/articles', { title: 'Manage articles', articles: records });
  } catch (error) { return next(error); }
}

async function comments(_req, res, next) {
  try {
    const records = await Comment.find().populate('author', 'username').populate('article', 'title').sort({ createdAt: -1 }).limit(100).lean();
    return res.render('admin/comments', { title: 'Moderate comments', comments: records });
  } catch (error) { return next(error); }
}

async function deleteComment(req, res, next) {
  if (!isValidId(req.params.id)) return res.status(404).render('error', { title: 'Not found', message: 'That comment does not exist.' });
  try {
    await Comment.findByIdAndDelete(req.params.id);
    return res.redirect('/admin/comments');
  } catch (error) { return next(error); }
}

module.exports = { dashboard, users, updateRole, deleteUser, articles, comments, deleteComment };
