import { Schema, model } from 'mongoose';

const paymentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subscription: { type: Schema.Types.ObjectId, ref: 'Subscription', default: null },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['created', 'paid', 'failed', 'refunded'], default: 'created', index: true },
    razorpayPaymentId: { type: String, default: null, unique: true, sparse: true },
    razorpayOrderId: { type: String, default: null },
    razorpaySubscriptionId: { type: String, default: null, index: true },
    method: { type: String, default: null },
    anonymized: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Payment = model('Payment', paymentSchema);
