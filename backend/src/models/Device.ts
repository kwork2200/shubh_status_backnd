import { Schema, model } from 'mongoose';

const deviceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true },
    platform: { type: String, enum: ['android', 'ios', 'web'], required: true },
    notificationCard: { type: Boolean, default: false },
    appVersion: { type: String, default: null },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

deviceSchema.index({ user: 1, token: 1 }, { unique: true });

export const Device = model('Device', deviceSchema);
