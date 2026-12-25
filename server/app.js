import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import formRoutes from './routes/formRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import responseRoutes from './routes/responseRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    exposedHeaders: ['Content-Disposition']
  })
);
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'formcraft-server' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/forms', formRoutes);
app.use('/api/forms', responseRoutes);
app.use('/api/public', publicRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;
