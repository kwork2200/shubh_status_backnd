import fs from 'fs';
import admin from 'firebase-admin';
import env from '../config/env';
import { logger } from '../config/logger';
import { Device } from '../models';

let initialized = false;

function init() {
  if (initialized) return;
  if (admin.apps.length) {
    initialized = true;
    return;
  }
  // Elastic Beanstalk resolves the Secrets Manager ARN to the full JSON value.
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (inline || (env.firebase.serviceAccountPath && fs.existsSync(env.firebase.serviceAccountPath))) {
    const serviceAccount = JSON.parse(inline || fs.readFileSync(env.firebase.serviceAccountPath, 'utf8'));
    if (!serviceAccount.project_id || (env.firebase.projectId && serviceAccount.project_id !== env.firebase.projectId)) {
      throw new Error('Firebase project mismatch');
    }
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId: env.firebase.projectId || serviceAccount.project_id });
    initialized = true;
    return;
  }
  if (env.firebase.projectId) {
    admin.initializeApp({ projectId: env.firebase.projectId });
    initialized = true;
  }
}

export function pushContent(title: string, body: string, data: Record<string, string>) {
  const { imageUrl: raw, ...metadata } = data;
  let imageUrl: string | undefined;
  if (raw) {
    try {
      const base = env.publicBaseUrl || (env.nodeEnv !== 'production' ? `http://127.0.0.1:${env.port}` : undefined);
      const url = raw.startsWith('/uploads/') ? new URL(raw, base) : new URL(raw);
      if (['https:', 'http:'].includes(url.protocol)) imageUrl = url.href;
    } catch {
      logger.warn('Missing or invalid public image URL; sending text notification');
    }
  }
  return {
    notification: { title, body, ...(imageUrl && { imageUrl }) },
    ...(imageUrl && { android: { notification: { imageUrl } } }),
    data: { ...metadata, ...(raw && { imageUrl: raw }) },
  };
}

// Data-only messages let the updated Android app render the same card in both
// Firebase isolates. Older clients still need the OS-rendered notification.
export function cardContent(title: string, body: string, data: Record<string, string>) {
  return { android: { priority: 'high' as const }, data: { ...data, title, body, layout: 'card_v1' } };
}

export async function sendPushToTokens(tokens: string[], title: string, body: string, data: Record<string, string> = {}, card = false) {
  const valid = tokens.filter(Boolean);
  if (!valid.length) return { sent: 0 };
  try {
    init();
  } catch {
    // Never log JSON parse errors: their messages may contain private key data.
    logger.error('Firebase initialization failed; check service account and project ID');
    return { sent: 0 };
  }
  if (!initialized || !admin.apps.length) {
    logger.debug({ title, recipients: valid.length }, 'FCM not configured; push skipped');
    return { sent: 0 };
  }
  try {
    const response = await admin.messaging().sendEachForMulticast({
      tokens: valid,
      ...(card ? cardContent(title, body, data) : pushContent(title, body, data)),
    });
    const stale = response.responses.flatMap((item, index) =>
      item.error?.code === 'messaging/registration-token-not-registered'
        ? [valid[index]] : []);
    if (stale.length) {
      await Device.deleteMany({ token: { $in: stale } });
    }
    if (response.failureCount) {
      logger.warn({
        accepted: response.successCount,
        rejected: response.failureCount,
        reasons: response.responses.filter(item => item.error).map(item => item.error?.code),
      }, 'FCM rejected notification');
    }
    return { sent: response.successCount };
  } catch (error) {
    logger.warn({ error }, 'FCM send failed');
    return { sent: 0 };
  }
}
