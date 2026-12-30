import cors from 'cors';
import express from 'express';
import bookRoutes from './routes/bookRoutes.js';
import { errorHandler, notFound } from './middleware/errors.js';

const app = express();
const allowedOrigins = (process.env.CLIENT_URL ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    const error = new Error('This origin is not allowed by the CORS policy.');
    error.statusCode = 403;
    callback(error);
  }
}));
app.use(express.json({ limit: '1mb' }));
app.get(['/', '/api'], (req, res) => res.json({
  name: 'Book Store API',
  status: 'ok',
  endpoints: {
    health: '/health',
    books: ['/books', '/api/books']
  }
}));
app.get(['/health', '/api/health'], (req, res) => res.json({ status: 'ok' }));

// Keep the original /books API working and also support the conventional /api prefix.
app.use('/books', bookRoutes);
app.use('/api/books', bookRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
