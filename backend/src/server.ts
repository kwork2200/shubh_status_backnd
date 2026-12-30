import { createApp } from './app';
import { connectDb } from './db/mongoose';
import env from './config/env';
import { logger } from './config/logger';
import { startCampaignScheduler } from './services/campaignService';

async function main() {
  await connectDb();
  startCampaignScheduler();
  const app = createApp();
  app.listen(env.port, process.env.HOST || '0.0.0.0', () => {
    logger.info(`Shubh Status backend listening on http://localhost:${env.port}`);
    logger.info(`Swagger docs: http://localhost:${env.port}/docs`);
  });
}

main().catch((error) => {
  logger.error({ error }, 'Failed to start server');
  process.exit(1);
});
