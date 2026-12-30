import pino from 'pino';
import env from './env';

export const logger = pino({
  redact: ['req.headers.authorization', 'req.headers.cookie'],
  level: env.nodeEnv === 'production' ? 'info' : 'debug',
  transport: env.nodeEnv === 'development' ? { target: 'pino-pretty', options: { colorize: true } } : undefined,
});
