const mongoose = require('mongoose');
const Article = require('../models/Article');
const Comment = require('../models/Comment');

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function validateArticle(body) {
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();
  if (title.length < 3 || title.length > 120) return { error: 'Title must be between 3 and 120 characters.' };
  if (content.length < 20 || content.length > 20000) return { error: 'Article must be between 20 and 20,000 characters.' };
  return { title, content };
}

async function listArticles(req, res, next) {
  try {
    const search = String(req.query.q || '').trim().slice(0, 80);
    const filter = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ title: new RegExp(escaped, 'i') }, { content: new RegExp(escaped, 'i') }];
    }
    const articles = await Article.find(filter)
      .populate('author', 'username')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return res.render('articles', { title: search ? `Search: ${search}` : 'The journal', articles, search });
  } catch (error) { return next(error); }
}

async function home(_req, res, next) {
  try {
    const articles = await Article.find().populate('author', 'username').sort({ createdAt: -1 }).limit(7).lean();
    return res.render('home', { title: 'Campus Journal', articles });
  } catch (error) { return next(error); }
}

async function showArticle(req, res, next) {
  if (!validId(req.params.id)) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
  try {
    const article = await Article.findById(req.params.id).populate('author', 'username').lean();
    if (!article) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
    const comments = await Comment.find({ article: article._id }).populate('author', 'username').sort({ createdAt: 1 }).lean();
    return res.render('article-detail', { title: article.title, article, comments, error: null });
  } catch (error) { return next(error); }
}

async function myArticles(req, res, next) {
  try {
    const articles = await Article.find({ author: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.render('my-articles', { title: 'My articles', articles });
  } catch (error) { return next(error); }
}

function showCreate(_req, res) {
  return res.render('article-form', { title: 'Write a story', article: null, error: null });
}

async function createArticle(req, res, next) {
  const values = validateArticle(req.body);
  if (values.error) return res.status(400).render('article-form', { title: 'Write a story', article: req.body, error: values.error });
  try {
    const article = await Article.create({ ...values, author: req.user._id });
    return res.redirect(`/articles/${article.id}`);
  } catch (error) { return next(error); }
}

async function showEdit(req, res, next) {
  if (!validId(req.params.id)) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
  try {
    const article = await Article.findById(req.params.id).lean();
    if (!article) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
    if (String(article.author) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).render('error', { title: 'Not your article', message: 'You can only edit stories you wrote.' });
    }
    return res.render('article-form', { title: 'Edit article', article, error: null });
  } catch (error) { return next(error); }
}

async function updateArticle(req, res, next) {
  if (!validId(req.params.id)) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
  const values = validateArticle(req.body);
  if (values.error) return res.status(400).render('article-form', {
    title: 'Edit article',
    article: { ...req.body, _id: req.params.id },
    error: values.error
  });
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== 'admin') filter.author = req.user._id;
    const article = await Article.findOneAndUpdate(filter, values, { new: true, runValidators: true });
    if (!article) return res.status(404).render('error', { title: 'Not found', message: 'That article is unavailable or you do not have permission to change it.' });
    return res.redirect(`/articles/${article.id}`);
  } catch (error) { return next(error); }
}

async function deleteArticle(req, res, next) {
  if (!validId(req.params.id)) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== 'admin') filter.author = req.user._id;
    const article = await Article.findOneAndDelete(filter);
    if (!article) return res.status(404).render('error', { title: 'Not found', message: 'That article is unavailable or you do not have permission to delete it.' });
    await Comment.deleteMany({ article: article._id });
    return res.redirect(req.user.role === 'admin' ? '/admin/articles' : '/my/articles');
  } catch (error) { return next(error); }
}

async function addComment(req, res, next) {
  if (!validId(req.params.id)) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
  const text = String(req.body.text || '').trim();
  if (text.length < 2 || text.length > 1000) {
    const article = await Article.findById(req.params.id).populate('author', 'username').lean();
    if (!article) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
    const comments = await Comment.find({ article: article._id }).populate('author', 'username').sort({ createdAt: 1 }).lean();
    return res.status(400).render('article-detail', { title: article.title, article, comments, error: 'Comment must be between 2 and 1,000 characters.' });
  }
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).render('error', { title: 'Not found', message: 'That article does not exist.' });
    await Comment.create({ text, article: article._id, author: req.user._id });
    return res.redirect(`/articles/${article.id}#comments`);
  } catch (error) { return next(error); }
}

async function deleteComment(req, res, next) {
  if (!validId(req.params.id) || !validId(req.params.commentId)) {
    return res.status(404).render('error', { title: 'Not found', message: 'That comment does not exist.' });
  }
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment || String(comment.article) !== req.params.id) {
      return res.status(404).render('error', { title: 'Not found', message: 'That comment does not exist.' });
    }
    if (String(comment.author) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).render('error', { title: 'Not your comment', message: 'You can only remove your own comments.' });
    }
    await comment.deleteOne();
    return res.redirect(`/articles/${req.params.id}#comments`);
  } catch (error) { return next(error); }
}

module.exports = {
  home, listArticles, showArticle, myArticles, showCreate, createArticle,
  showEdit, updateArticle, deleteArticle, addComment, deleteComment, validateArticle
};
