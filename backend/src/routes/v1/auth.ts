import { Router } from 'express';
import { requireUser } from '../../middleware/auth';
import { findOrCreateUserByPhone, revokeRefreshToken, rotateRefreshToken } from '../../services/authService';
import { credentials, Provider, socialUser, verifyIdentity } from '../../services/socialAuthService';
import { sendOtp, verifyOtp } from '../../services/otpService';
import { subscriptionForUser } from '../../services/subscriptionService';
import { userJSON } from '../../utils/serializers';
import { userAuthResponse } from '../../utils/authResponse';
import { authLimiter, otpLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { logoutSchema, refreshSchema, sendOtpSchema, verifyOtpSchema } from '../../validators';
import { ok } from '../../utils/response';

const router = Router();

router.post('/send-otp', otpLimiter, validate(sendOtpSchema), async (req, res, next) => {
  try {
    const name = req.body.name;
    const result = await sendOtp(req.body.phone, 'login', undefined, {
      name,
      whatsappOptIn: req.body.whatsappOptIn,
    });
    ok(res, result);
  } catch (error) {
    next(error);
  }
});

router.post('/verify-otp', otpLimiter, validate(verifyOtpSchema), async (req, res, next) => {
  try {
    const { otpRecord } = await verifyOtp(req.body.phone, req.body.otp, 'login');
    const meta = (otpRecord.meta || {}) as Record<string, any>;
    const name = meta.name || 'Shubh User';
    const whatsappOptIn = meta.whatsappOptIn;
    const { user, isNewUser } = await findOrCreateUserByPhone(req.body.phone, name, whatsappOptIn);
    ok(res, await userAuthResponse(user, isNewUser, req.lang, null, req.ip, req.headers['user-agent']));
  } catch (error) {
    next(error);
  }
});

for (const provider of Object.keys(credentials) as Provider[]) {
  router.post('/' + provider, authLimiter, validate(credentials[provider]), async (req, res, next) => {
    try {
      const identity = await verifyIdentity(provider, req.body);
      const { user, isNewUser } = await socialUser(provider, identity);
      ok(res, await userAuthResponse(user, isNewUser, req.lang, null, req.ip, req.headers['user-agent']));
    } catch (error) { next(error); }
  });
  router.post('/link/' + provider, requireUser, authLimiter, validate(credentials[provider]), async (req, res, next) => {
    try {
      const identity = await verifyIdentity(provider, req.body);
      const { user } = await socialUser(provider, identity, req.user);
      ok(res, userJSON(user, req.lang, await subscriptionForUser(String(user._id), req.lang)));
    } catch (error) { next(error); }
  });
}

router.post('/refresh', authLimiter, validate(refreshSchema), async (req, res, next) => {
  try {
    const tokens = await rotateRefreshToken(req.body.refreshToken, req.ip, req.headers['user-agent']);
    ok(res, tokens);
  } catch (error) {
    next(error);
  }
});

router.post('/logout', authLimiter, validate(logoutSchema), async (req, res, next) => {
  try {
    await revokeRefreshToken(req.body.refreshToken, req.body.deviceToken);
    ok(res, { loggedOut: true });
  } catch (error) {
    next(error);
  }
});

export default router;
