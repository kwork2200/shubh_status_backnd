import { Router } from 'express';
import { Category, Device, Greeting, Payment, Session, User } from '../../models';
import { sendOtp, verifyOtp } from '../../services/otpService';
import { subscriptionForUser } from '../../services/subscriptionService';
import { deleteStoredImage, saveImage } from '../../services/storageService';
import { ApiError } from '../../utils/errors';
import { normalizeIndianPhone } from '../../utils/phone';
import { userJSON } from '../../utils/serializers';
import { requireUser } from '../../middleware/auth';
import { uploadSingle } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { patchMeSchema, phoneSendSchema, phoneVerifySchema } from '../../validators';
import { ok } from '../../utils/response';

const router = Router();
router.use(requireUser);

async function currentUserJSON(req: any) {
  const premium = await subscriptionForUser(String(req.user._id), req.lang);
  return userJSON(req.user, req.lang, premium);
}

router.get('/', async (req, res, next) => {
  try {
    ok(res, await currentUserJSON(req));
  } catch (error) {
    next(error);
  }
});

router.patch('/', validate(patchMeSchema), async (req, res, next) => {
  try {
    const user = req.user;
    if (req.body.name !== undefined) user.name = req.body.name;
    if (req.body.language !== undefined) user.language = req.body.language;
    if (req.body.whatsappOptIn !== undefined) user.whatsappOptIn = req.body.whatsappOptIn;
    if (req.body.interests !== undefined) {
      const count = await Category.countDocuments({ _id: { $in: req.body.interests }, active: true });
      if (count !== req.body.interests.length) throw new ApiError(400, 'INVALID_INTERESTS', 'Invalid interests');
      user.interests = req.body.interests;
    }
    await user.save();
    ok(res, await currentUserJSON(req));
  } catch (error) {
    next(error);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const userId = req.user._id;
    await Session.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await Device.deleteMany({ user: userId });
    await deleteStoredImage(req.user.photoUrl);
    await deleteStoredImage(req.user.greetingPhotoUrl);
    for (const url of req.user.greetingPhotos.values()) await deleteStoredImage(url);
    await Payment.updateMany({ user: userId }, { $set: { anonymized: true } });
    await User.findByIdAndDelete(userId);
    ok(res, { deleted: true });
  } catch (error) {
    next(error);
  }
});

router.post('/greetings/:id/photo', uploadSingle('photo'), async (req, res, next) => {
  try {
    const id = req.params.id.toLowerCase();
    if (!/^[a-f0-9]{24}$/.test(id) || !await Greeting.exists({ _id: id, active: true })) {
      throw new ApiError(404, 'GREETING_NOT_FOUND', 'Greeting not found');
    }
    const photoUrl = await saveImage(req.file, 'avatar');
    const before = await User.findByIdAndUpdate(req.user._id, { $set: { [`greetingPhotos.${id}`]: photoUrl } });
    if (!before) {
      await deleteStoredImage(photoUrl);
      throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    }
    await deleteStoredImage(before.greetingPhotos?.get(id));
    ok(res, { greetingId: id, photoUrl });
  } catch (error) { next(error); }
});

router.delete('/greetings/:id/photo', async (req, res, next) => {
  try {
    const id = req.params.id.toLowerCase();
    if (!/^[a-f0-9]{24}$/.test(id)) throw new ApiError(400, 'INVALID_ID', 'Invalid greeting');
    const before = await User.findByIdAndUpdate(req.user._id, { $unset: { [`greetingPhotos.${id}`]: 1 } });
    await deleteStoredImage(before?.greetingPhotos?.get(id));
    ok(res, { greetingId: id, photoUrl: null });
  } catch (error) { next(error); }
});

router.post('/greeting-photo', uploadSingle('photo'), async (req, res, next) => {
  try {
    const photoUrl = await saveImage(req.file, 'avatar');
    const before = await User.findByIdAndUpdate(req.user._id, { $set: { greetingPhotoUrl: photoUrl } });
    if (!before) {
      await deleteStoredImage(photoUrl);
      throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    }
    await deleteStoredImage(before.greetingPhotoUrl);
    ok(res, { photoUrl });
  } catch (error) { next(error); }
});

router.delete('/greeting-photo', async (req, res, next) => {
  try {
    const before = await User.findByIdAndUpdate(req.user._id, { $set: { greetingPhotoUrl: null } });
    await deleteStoredImage(before?.greetingPhotoUrl);
    ok(res, { photoUrl: null });
  } catch (error) { next(error); }
});

router.post('/photo', uploadSingle('photo'), async (req, res, next) => {
  try {
    const photoUrl = await saveImage(req.file, 'avatar');
    req.user.photoUrl = photoUrl;
    await req.user.save();
    ok(res, { photoUrl });
  } catch (error) {
    next(error);
  }
});

router.delete('/photo', async (req, res, next) => {
  try {
    req.user.photoUrl = null;
    await req.user.save();
    ok(res, { photoUrl: null });
  } catch (error) {
    next(error);
  }
});

router.post('/phone/send-otp', validate(phoneSendSchema), async (req, res, next) => {
  try {
    const result = await sendOtp(req.body.phone, 'phone_change', String(req.user._id), { userId: String(req.user._id) });
    ok(res, result);
  } catch (error) {
    next(error);
  }
});

router.post('/phone/verify', validate(phoneVerifySchema), async (req, res, next) => {
  try {
    await verifyOtp(req.body.phone, req.body.otp, 'phone_change', String(req.user._id));
    const phone = normalizeIndianPhone(req.body.phone);
    const existing = await User.findOne({ phone, _id: { $ne: req.user._id } });
    if (existing) throw new ApiError(409, 'PHONE_TAKEN', 'Phone number already in use');
    if (phone !== req.user.phone) req.user.truecallerId = undefined;
    req.user.phone = phone;
    await req.user.save();
    ok(res, await currentUserJSON(req));
  } catch (error) {
    next(error);
  }
});

export default router;
