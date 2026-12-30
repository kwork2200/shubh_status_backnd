import { Schema, model } from 'mongoose';

const campaignSchema = new Schema(
  {
    topicKey: { type: String, trim: true, lowercase: true },
    automatic: { type: Boolean, default: false },
    title: { type: Schema.Types.Mixed, required: true, default: { en: '', hi: '' } },
    body: { type: Schema.Types.Mixed, required: true, default: { en: '', hi: '' } },
    imageUrl: { type: String, default: null },
    greeting: { type: Schema.Types.ObjectId, ref: 'Greeting', default: null },
    audience: {
      type: { type: String, enum: ['all', 'free', 'premium', 'language', 'interest'], default: 'all' },
      value: { type: Schema.Types.Mixed, default: null },
    },
    scheduleAt: { type: Date, default: null, index: true },
    status: { type: String, enum: ['draft', 'scheduled', 'sending', 'sent', 'failed'], default: 'draft', index: true },
    sentCount: { type: Number, default: 0 },
    pushAccepted: Number,
    pushTargets: Number,
    createdBy: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true }
);

export const Campaign = model('Campaign', campaignSchema);
