import { Schema, model } from 'mongoose';

const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin', default: null, index: true },
    refreshTokenHash: { type: String, required: true, unique: true },
    deviceToken: { type: String, default: null },
    userAgent: { type: String, default: null },
    ip: { type: String, default: null },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Session = model('Session', sessionSchema);
