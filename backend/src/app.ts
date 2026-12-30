import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { pinoHttp } from 'pino-http';
import { logger } from './config/logger';
import { languageMiddleware } from './middleware/auth';
import { errorHandler, notFound } from './middleware/errorHandler';
import adminRoutes from './routes/admin';
import v1Routes from './routes/v1';
import webhookRoutes from './routes/webhook';
import { swaggerDocument } from './swagger';
import { liveUpdates, publishAdminChanges } from './services/liveUpdates';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(pinoHttp({ logger }));
  app.use(languageMiddleware);

  app.use('/api/webhooks', express.raw({ type: '*/*' }), webhookRoutes);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads'), {
    setHeaders: (res) => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
  }));

  app.get('/health', (_req, res) => res.json({ success: true, data: { status: 'ok' } }));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  app.get('/api/docs.json', (_req, res) => res.json(swaggerDocument));

  app.get('/api/v1/events', liveUpdates);
  app.use('/api/v1', v1Routes);
  app.use('/api/admin', publishAdminChanges, adminRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
