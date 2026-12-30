import { z } from 'zod';
import env from '../config/env';
import { User } from '../models';
import { ApiError } from '../utils/errors';
import { isValidIndianPhone, normalizeIndianPhone } from '../utils/phone';
import { verifyGoogleIdToken } from './googleAuthService';

const token = z.string().trim().min(10).max(8192);
export const credentials = {
  google: z.object({ idToken: token }),
  facebook: z.object({ accessToken: token }),
  truecaller: z.object({ authorizationCode: token, codeVerifier: z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/) }),
};
export type Provider = keyof typeof credentials;
type Identity = { id: string; name: string; email?: string; phone?: string };

function invalid() {
  return new ApiError(401, 'PROVIDER_AUTH_FAILED', 'Login could not be verified');
}
async function request(url: string, options: RequestInit) {
  try {
    const result = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!result.ok && result.status < 500) throw invalid();
    if (!result.ok) throw new Error();
    return z.record(z.any()).parse(await result.json());
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(502, 'PROVIDER_UNAVAILABLE', 'Login service unavailable');
  }
}

export async function verifyIdentity(provider: Provider, body: Record<string, string>): Promise<Identity> {
  const unavailable = new ApiError(503, 'PROVIDER_NOT_CONFIGURED', 'Login provider not configured');
  if (provider === 'google') {
    const profile = await verifyGoogleIdToken(body.idToken);
    return { id: profile.googleId, name: profile.name, email: profile.email || undefined };
  }
  if (provider === 'facebook') {
    if (!env.facebookAppId || !env.facebookSecret) throw unavailable;
    const graph = 'https://graph.facebook.com/v23.0';
    const { data } = await request(graph + '/debug_token?input_token=' + encodeURIComponent(body.accessToken), {
      headers: { Authorization: 'Bearer ' + env.facebookAppId + '|' + env.facebookSecret },
    });
    if (data?.is_valid !== true || data.app_id !== env.facebookAppId || !data.user_id || data.type !== 'USER') throw invalid();
    const profile = await request(graph + '/me?fields=id,name,email', {
      headers: { Authorization: 'Bearer ' + body.accessToken },
    });
    if (profile.id !== data.user_id) throw invalid();
    return { id: profile.id, name: profile.name || 'Facebook User', email: profile.email };
  }
  if (!env.truecallerClientId) throw unavailable;
  const result = await request('https://oauth-account-noneu.truecaller.com/v1/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code', client_id: env.truecallerClientId,
      code: body.authorizationCode, code_verifier: body.codeVerifier,
    }),
  });
  if (!result.access_token) throw invalid();
  const profile = await request('https://oauth-account-noneu.truecaller.com/v1/userinfo', {
    headers: { Authorization: 'Bearer ' + result.access_token },
  });
  if (!profile.sub || profile.phone_number_verified !== true || !isValidIndianPhone(profile.phone_number)) throw invalid();
  return { id: profile.sub, phone: normalizeIndianPhone(profile.phone_number), name: profile.name || profile.given_name || 'Shubh User' };
}

export async function socialUser(provider: Provider, identity: Identity, current?: InstanceType<typeof User>) {
  const key = `${provider}Id` as const;
  const conflict = new ApiError(409, 'LOGIN_ALREADY_LINKED', 'Login or phone already belongs to another account');
  const owner = await User.findOne({ [key]: identity.id });
  // Only a verified phone can match an OTP account. Email alone never authorizes a merge.
  const byPhone = identity.phone ? await User.findOne({ phone: identity.phone }) : null;
  const user = current || owner || byPhone;
  try {
    if (!user) {
      const created = await User.create({
        [key]: identity.id, name: identity.name, email: identity.email, phone: identity.phone,
        [provider + 'Email']: identity.email,
      });
      return { user: created, isNewUser: true };
    }
    if (user.status !== 'active') throw new ApiError(403, 'USER_BLOCKED', 'User is blocked');
    if ((owner && !owner._id.equals(user._id)) || (byPhone && !byPhone._id.equals(user._id)) ||
        (identity.phone && user.phone && identity.phone !== user.phone)) throw conflict;
    const fields: Record<string, string> = { [key]: identity.id };
    if (identity.phone) fields.phone = identity.phone;
    if (identity.email) {
      fields[provider + 'Email'] = identity.email;
      if (!user.email) fields.email = identity.email;
    }
    const updated = await User.findOneAndUpdate({
      _id: user._id, status: 'active', [key]: { $in: [null, identity.id] },
      ...(identity.phone && { phone: { $in: [null, identity.phone] } }),
    }, { $set: fields }, { new: true });
    if (!updated) throw conflict;
    return { user: updated, isNewUser: false };
  } catch (error: any) {
    if (error.code === 11000) throw conflict;
    throw error;
  }
}
