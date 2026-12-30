import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimit.js';
import apiRoutes from './routes/index.js';
import { UPLOADS_ROOT } from './utils/uploads.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.CORS_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      if (env.NODE_ENV === 'development' && /^http:\/\/localhost:\d+$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: false }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(
  '/uploads',
  express.static(UPLOADS_ROOT, {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  })
);

app.use('/api', generalLimiter, apiRoutes);

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'YES INTERNET – Smart Travel Agency API',
    health: '/api/health',
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
