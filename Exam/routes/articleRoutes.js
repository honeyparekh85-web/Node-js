const express = require('express');
const controller = require('../controllers/articleController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.get('/', controller.home);
router.get('/articles', controller.listArticles);
router.get('/my/articles', requireAuth, controller.myArticles);
router.get('/articles/new', requireAuth, controller.showCreate);
router.post('/articles', requireAuth, controller.createArticle);
router.get('/articles/:id/edit', requireAuth, controller.showEdit);
router.post('/articles/:id/edit', requireAuth, controller.updateArticle);
router.post('/articles/:id/delete', requireAuth, controller.deleteArticle);
router.post('/articles/:id/comments', requireAuth, controller.addComment);
router.post('/articles/:id/comments/:commentId/delete', requireAuth, controller.deleteComment);
router.get('/articles/:id', controller.showArticle);

module.exports = router;
