require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const connectDatabase = require('./config/db');
const { loadCurrentUser } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errors');
const authRoutes = require('./routes/authRoutes');
const articleRoutes = require('./routes/articleRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');
app.use(express.urlencoded({ extended: false, limit: '30kb' }));
app.use(express.json({ limit: '30kb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(loadCurrentUser);
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.notice = String(req.query.notice || '');
  res.locals.formatDate = (date) => new Date(date).toLocaleDateString('en', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
  next();
});
app.use(authRoutes);
app.use('/admin', adminRoutes);
app.use(articleRoutes);
app.use(notFound);
app.use(errorHandler);

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters. Copy .env.example to .env.');
  }
  await connectDatabase();
  const port = Number(process.env.PORT) || 3000;
  return app.listen(port, () => console.log(`Campus Journal is running on http://localhost:${port}`));
}

if (require.main === module) {
  start().catch((error) => {
    console.error(`Startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { app, start };
