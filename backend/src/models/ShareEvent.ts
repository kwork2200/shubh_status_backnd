import { Schema, model } from 'mongoose';

const shareEventSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    greeting: { type: Schema.Types.ObjectId, ref: 'Greeting', required: true, index: true },
    action: { type: String, enum: ['share', 'download'], required: true },
    withPhoto: { type: Boolean, default: false },
  },
  { timestamps: true }
);

shareEventSchema.index({ greeting: 1, action: 1, createdAt: -1 });

export const ShareEvent = model('ShareEvent', shareEventSchema);
