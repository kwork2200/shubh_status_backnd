import { issueUserTokens } from '../services/authService';
import { subscriptionForUser } from '../services/subscriptionService';
import { userJSON } from './serializers';

export async function userAuthResponse(user: any, isNewUser: boolean, lang = 'en', deviceToken?: string | null, ip?: string, userAgent?: string) {
  const tokens = await issueUserTokens(user, deviceToken, ip, userAgent);
  const premium = await subscriptionForUser(String(user._id), lang);
  return {
    ...tokens,
    isNewUser,
    user: userJSON(user, lang, premium),
  };
}
