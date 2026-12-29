const path = require('path');
const express = require('express');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const itemRoutes = require('./routes/items');
const contactRoutes = require('./routes/contact');
const adminRoutes = require('./routes/admin');
const { requireAuth } = require('./middleware/auth');
const User = require('./models/User');
const { InputError } = require('./utils/validation');

const app = express();
const views = path.join(__dirname, '..', 'views');
const publicDir = path.join(__dirname, '..', 'public');

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
      fontSrc: ["'self'", 'data:', 'https://cdn.jsdelivr.net'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use(session({
  name: 'campus.sid',
  secret: process.env.SESSION_SECRET || 'development-secret-not-for-production',
  resave: false,
  saveUninitialized: false,
  store: process.env.NODE_ENV === 'test'
    ? undefined
    : MongoStore.create({
        mongoUrl: process.env.MONGODB_URI,
        collectionName: 'sessions',
        ttl: 60 * 60 * 24 * 7
      }),
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/admin/auth/login', authLimiter);
app.use('/api/contact', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false
}));

app.use('/assets', express.static(path.join(publicDir, 'assets'), {
  maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0
}));

function page(file) {
  return (_req, res) => res.sendFile(path.join(views, file));
}

function requirePage(role) {
  return (req, res, next) => {
    if (!req.session.userId) return res.redirect(role === 'admin' ? '/admin/login' : '/login');
    User.findById(req.session.userId)
      .select('_id name email role isActive')
      .then((user) => {
        if (!user || !user.isActive) {
          return req.session.destroy(() => res.redirect(role === 'admin' ? '/admin/login' : '/login'));
        }
        if (role && user.role !== role) {
          return res.redirect(user.role === 'admin' ? '/admin' : '/dashboard');
        }
        req.user = user;
        return next();
      })
      .catch(next);
  };
}

app.get('/', page('index.html'));
app.get('/about', page('about.html'));
app.get('/contact', page('contact.html'));
app.get('/login', page('login.html'));
app.get('/register', page('register.html'));
app.get('/admin/login', page('admin-login.html'));

app.get(['/dashboard', '/dashboard.html'], requirePage('user'), page('dashboard.html'));
app.get(['/admin', '/admin/dashboard', '/admin/dashboard.html'], requirePage('admin'), page('admin-dashboard.html'));

app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use((req, res, next) => {
  if (!req.path.startsWith('/api/')) return next();
  return res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((req, res) => {
  res.status(404).sendFile(path.join(views, 'not-found.html'));
});

app.use((error, _req, res, _next) => {
  if (error && error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Please submit valid JSON.' });
  }
  if (error instanceof InputError) {
    return res.status(400).json({ error: error.message });
  }
  console.error(error);
  if (res.headersSent) return;
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

module.exports = app;
