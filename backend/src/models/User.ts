import { Schema, model } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: String,
    email: { type: String, default: null },
    googleId: String, googleEmail: String,
    facebookId: String, facebookEmail: String,
    truecallerId: String,
    photoUrl: { type: String, default: null },
    greetingPhotoUrl: { type: String, default: null },
    greetingPhotos: { type: Map, of: String, default: {} },
    language: { type: String, default: 'en' },
    interests: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    whatsappOptIn: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'blocked'], default: 'active', index: true },
    notificationSettings: {
      preferredTime: { type: String, default: '07:00' },
      topics: { type: Map, of: Boolean, default: {} },
    },
  },
  { timestamps: true }
);

for (const field of ['phone', 'googleId', 'facebookId', 'truecallerId']) {
  userSchema.index({ [field]: 1 }, {
    name: field + '_unique_string', unique: true, partialFilterExpression: { [field]: { $type: 'string' } },
  });
}

export const User = model('User', userSchema);
