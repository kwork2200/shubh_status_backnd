import { OAuth2Client } from 'google-auth-library';
import env from '../config/env';
import { ApiError } from '../utils/errors';

const client = new OAuth2Client(env.googleClientId || undefined);

export async function verifyGoogleIdToken(idToken: string) {
  if (!env.googleClientId) throw new ApiError(503, 'PROVIDER_NOT_CONFIGURED', 'Google login not configured');
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: env.googleClientId || undefined });
    const payload = ticket.getPayload();
    if (!payload?.sub) throw new Error('missing sub');
    return {
      googleId: payload.sub,
      email: payload.email_verified ? payload.email : null,
      name: payload.name || payload.email?.split('@')[0] || 'Google User',
    };
  } catch (error) {
    throw new ApiError(401, 'GOOGLE_AUTH_FAILED', 'Google login failed');
  }
}
