import { Schema, model } from 'mongoose';

const planSchema = new Schema(
  {
    name: { type: Schema.Types.Mixed, required: true, default: { en: '', hi: '' } },
    period: { type: String, enum: ['monthly', 'yearly'], required: true },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    trialDays: { type: Number, default: 0, min: 0 },
    benefits: { type: Schema.Types.Mixed, default: { en: [], hi: [] } },
    razorpayPlanId: { type: String, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Plan = model('Plan', planSchema);
