import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { globalLimiter } from './middlewares/rateLimiter.js';
import { errorHandler } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.js';
import jobRoutes from './routes/jobs.js';
import referralRoutes from './routes/referrals.js';
import adminRoutes from './routes/admin.js';
import proRoutes from './routes/pro.js';
import cvRoutes from './routes/cv.js';
import healthRoutes from './routes/health.js';
import studentRoutes from './routes/student.js';
import importRoutes from './routes/import.js';
import aiRoutes from './routes/ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const openapiPath = path.resolve(__dirname, '../docs/openapi.yaml');

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(globalLimiter);

  app.get('/', (_req, res) => {
    res.json({ name: 'RefJobb API', version: env.API_VERSION, docs: '/api/docs' });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/referrals', referralRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/v1/cv', cvRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/admin/import', importRoutes);
  app.use('/api/ai-pro', proRoutes);
  app.use('/api/ai', aiRoutes);

  try {
    const swaggerDoc = YAML.load(openapiPath);
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));
  } catch {
    app.get('/api/docs', (_req, res) => res.json({ message: 'OpenAPI spec loading unavailable' }));
  }

  // 404 JSON for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use(errorHandler);
  return app;
}
