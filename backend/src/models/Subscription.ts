import { Schema, model } from 'mongoose';

const subscriptionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: Schema.Types.ObjectId, ref: 'Plan', default: null },
    status: { type: String, enum: ['none', 'trial', 'active', 'cancelled', 'expired'], default: 'none', index: true },
    source: { type: String, enum: ['razorpay', 'manual', 'trial'], default: 'razorpay' },
    razorpaySubscriptionId: { type: String, default: null, index: true },
    razorpayPaymentId: { type: String, default: null },
    startedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null, index: true },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Subscription = model('Subscription', subscriptionSchema);
