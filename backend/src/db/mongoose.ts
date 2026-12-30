import mongoose from 'mongoose';
import env from '../config/env';
import { logger } from '../config/logger';

export async function connectDb(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  logger.info({ uri: env.mongoUri.replace(/\/\/.*@/, '//***@') }, 'MongoDB connected');
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
