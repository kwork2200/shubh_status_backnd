import { Schema, model } from 'mongoose';

const revenueCatWebhookEventSchema = new Schema({
  eventId: { type: String, required: true, unique: true },
  type: { type: String, required: true },
  processedAt: { type: Date, default: null },
}, { timestamps: true });

export const RevenueCatWebhookEvent = model('RevenueCatWebhookEvent', revenueCatWebhookEventSchema);
