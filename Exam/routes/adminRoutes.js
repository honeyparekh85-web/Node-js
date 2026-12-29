const express = require('express');
const admin = require('../controllers/adminController');
const articles = require('../controllers/articleController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireAdmin);
router.get('/', admin.dashboard);
router.get('/users', admin.users);
router.post('/users/:id/role', admin.updateRole);
router.post('/users/:id/delete', admin.deleteUser);
router.get('/articles', admin.articles);
router.get('/articles/new', articles.showCreate);
router.post('/articles', articles.createArticle);
router.get('/articles/:id/edit', articles.showEdit);
router.post('/articles/:id/edit', articles.updateArticle);
router.post('/articles/:id/delete', articles.deleteArticle);
router.get('/comments', admin.comments);
router.post('/comments/:id/delete', admin.deleteComment);

module.exports = router;
