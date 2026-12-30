import { Schema, model } from 'mongoose';

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    campaign: { type: Schema.Types.ObjectId, ref: 'Campaign', default: null },
    title: { type: Schema.Types.Mixed, required: true },
    body: { type: Schema.Types.Mixed, required: true },
    imageUrl: { type: String, default: null },
    greeting: { type: Schema.Types.ObjectId, ref: 'Greeting', default: null },
    pushPending: Boolean,
    pushTargets: Number,
    pushAccepted: Number,
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

notificationSchema.index({ campaign: 1, user: 1 });

export const Notification = model('Notification', notificationSchema);
